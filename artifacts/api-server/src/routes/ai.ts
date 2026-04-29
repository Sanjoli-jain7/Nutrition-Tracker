import { Router, type IRouter } from "express";
import { and, eq, gte } from "drizzle-orm";
import { db, mealsTable } from "@workspace/db";
import { PredictTdeeBody, ParseMealBody } from "@workspace/api-zod";
import { requireAuth, type AuthedRequest } from "../lib/auth";
import { predictTdee, trainModel } from "../lib/mlModel";
import { parseMealText } from "../lib/nlpParser";
import { FOOD_DB, computeNutrition } from "../lib/foodDatabase";

const router: IRouter = Router();

router.post("/ai/predict-tdee", async (req, res): Promise<void> => {
  const parsed = PredictTdeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const result = predictTdee(parsed.data);
  res.json(result);
});

router.get("/ai/model-info", async (_req, res): Promise<void> => {
  const model = trainModel();
  res.json({
    weights: {
      weight: +model.weights.weight.toFixed(3),
      height: +model.weights.height.toFixed(3),
      age: +model.weights.age.toFixed(3),
      bias: +model.weights.bias.toFixed(2),
      activityFactor: model.weights.activityFactor,
    },
    trainedOn: model.trainedOn,
    iterations: model.iterations,
    finalLoss: +model.finalLoss.toFixed(6),
    sampleData: model.sampleData,
  });
});

router.post("/ai/parse-meal", async (req, res): Promise<void> => {
  const parsed = ParseMealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const items = parseMealText(parsed.data.text);
  const totalCalories = items.reduce((s, i) => s + i.calories, 0);
  res.json({ items, totalCalories });
});

router.get("/ai/recommendations", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const todayRows = await db
    .select()
    .from(mealsTable)
    .where(
      and(
        eq(mealsTable.userId, req.user!.id),
        gte(mealsTable.eatenAt, start),
      ),
    );
  let consumed = 0,
    protein = 0;
  for (const r of todayRows) {
    consumed += r.calories;
    protein += r.protein;
  }
  const target = req.user!.targetCalories ?? 2000;
  const remaining = Math.max(0, Math.round(target - consumed));
  const goal = req.user!.goal ?? "maintain";
  const proteinTarget = Math.round((req.user!.weightKg ?? 65) * 1.6);
  const proteinDeficit = Math.max(0, proteinTarget - protein);

  let reason: string;
  let scored = FOOD_DB.map((food) => {
    const serving = food.defaultServingG;
    const n = computeNutrition(food, serving);
    let score = 0;
    const why: string[] = [];

    // Goal-aware scoring
    if (goal === "lose") {
      if (food.caloriesPer100g < 120) {
        score += 3;
        why.push("low-calorie");
      }
      if (food.sugarPer100g > 15) score -= 3;
      if (food.fatPer100g > 25) score -= 1;
    } else if (goal === "gain") {
      if (food.caloriesPer100g > 200) {
        score += 2;
        why.push("calorie-dense");
      }
    }

    // Remaining calorie awareness
    if (n.calories <= remaining + 20) {
      score += 2;
    } else {
      score -= 4;
    }

    // Protein deficit boost
    if (proteinDeficit > 5 && food.proteinPer100g >= 15) {
      score += 4;
      why.push("high-protein");
    }

    // Always prefer real food over fast food
    if (food.category === "Fast Food" || food.category === "Sweets") {
      score -= 2;
    }
    if (food.category === "Vegetables" || food.category === "Protein") {
      score += 1;
    }

    return {
      food: {
        name: food.name,
        caloriesPer100g: food.caloriesPer100g,
        proteinPer100g: food.proteinPer100g,
        carbsPer100g: food.carbsPer100g,
        fatPer100g: food.fatPer100g,
        defaultServingG: food.defaultServingG,
        category: food.category,
      },
      score,
      why: why.length ? why.join(", ") : `fits your ${goal} plan`,
      suggestedServingG: serving,
      calories: n.calories,
      protein: n.protein,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  scored = scored.slice(0, 8);

  if (proteinDeficit > 10) {
    reason = `You're ${proteinDeficit}g short on protein. Here are protein-rich picks that fit your remaining calories.`;
  } else if (remaining < 200) {
    reason = `Only ${remaining} calories left today. These light options keep you on plan.`;
  } else if (goal === "lose") {
    reason = `${remaining} calories remaining. These low-calorie, nutrient-dense foods support your weight-loss goal.`;
  } else if (goal === "gain") {
    reason = `${remaining} calories remaining. These calorie-dense options help you hit your gain target.`;
  } else {
    reason = `${remaining} calories remaining. Balanced picks to round out your day.`;
  }

  res.json({
    reason,
    remainingCalories: remaining,
    proteinDeficitG: proteinDeficit,
    items: scored,
  });
});

router.get("/ai/patterns", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const since = new Date();
  since.setDate(since.getDate() - 14);
  since.setHours(0, 0, 0, 0);
  const rows = await db
    .select()
    .from(mealsTable)
    .where(
      and(
        eq(mealsTable.userId, req.user!.id),
        gte(mealsTable.eatenAt, since),
      ),
    );

  const byHour = new Map<number, { hour: number; calories: number; sugar: number }>();
  for (let h = 0; h < 24; h++) byHour.set(h, { hour: h, calories: 0, sugar: 0 });
  const byMealType = new Map<string, { mealType: string; calories: number; count: number }>();

  let totalCalories = 0,
    totalProtein = 0,
    totalSugar = 0,
    totalFat = 0,
    totalCarbs = 0;
  let eveningSugar = 0;

  const days = new Set<string>();

  for (const r of rows) {
    const hour = new Date(r.eatenAt).getHours();
    const slot = byHour.get(hour)!;
    slot.calories += r.calories;
    slot.sugar += r.sugar;
    if (!byMealType.has(r.mealType))
      byMealType.set(r.mealType, { mealType: r.mealType, calories: 0, count: 0 });
    const b = byMealType.get(r.mealType)!;
    b.calories += r.calories;
    b.count += 1;

    totalCalories += r.calories;
    totalProtein += r.protein;
    totalSugar += r.sugar;
    totalFat += r.fat;
    totalCarbs += r.carbs;
    if (hour >= 18) eveningSugar += r.sugar;
    days.add(new Date(r.eatenAt).toISOString().substring(0, 10));
  }

  const daysAnalyzed = Math.max(1, days.size);
  const avgCalsPerDay = totalCalories / daysAnalyzed;
  const avgProteinPerDay = totalProtein / daysAnalyzed;
  const avgSugarPerDay = totalSugar / daysAnalyzed;
  const proteinPctOfCals = totalCalories ? (totalProtein * 4) / totalCalories : 0;
  const fatPctOfCals = totalCalories ? (totalFat * 9) / totalCalories : 0;
  const carbsPctOfCals = totalCalories ? (totalCarbs * 4) / totalCalories : 0;

  const insights: { title: string; body: string; severity: string }[] = [];

  if (rows.length === 0) {
    insights.push({
      title: "Start logging to see patterns",
      body: "Add a few meals and we'll surface insights from your eating habits.",
      severity: "info",
    });
  } else {
    if (eveningSugar / daysAnalyzed > 25) {
      insights.push({
        title: "High evening sugar intake",
        body: `On average you take in ${Math.round(eveningSugar / daysAnalyzed)}g of sugar after 6 PM. Try fruit instead of sweets.`,
        severity: "warn",
      });
    }
    if (proteinPctOfCals < 0.15 && totalCalories > 0) {
      insights.push({
        title: "Protein intake is low",
        body: `Protein is only ${Math.round(proteinPctOfCals * 100)}% of your calories. Aim for 20–30%.`,
        severity: "warn",
      });
    } else if (proteinPctOfCals >= 0.2) {
      insights.push({
        title: "Solid protein intake",
        body: `Protein makes up ${Math.round(proteinPctOfCals * 100)}% of your calories. Keep it up.`,
        severity: "good",
      });
    }
    if (fatPctOfCals > 0.4) {
      insights.push({
        title: "Fat ratio runs high",
        body: `Fat is ${Math.round(fatPctOfCals * 100)}% of your calories. The healthy range is 20–35%.`,
        severity: "warn",
      });
    }
    if (avgSugarPerDay > 50) {
      insights.push({
        title: "Daily sugar is over the recommended limit",
        body: `Average ${Math.round(avgSugarPerDay)}g/day. WHO recommends staying under 50g.`,
        severity: "warn",
      });
    }
    const target = req.user!.targetCalories ?? 2000;
    if (avgCalsPerDay > target + 200) {
      insights.push({
        title: "Trending over your daily target",
        body: `Average ${Math.round(avgCalsPerDay)} kcal/day vs target ${target}. Consider lighter dinners.`,
        severity: "warn",
      });
    } else if (avgCalsPerDay < target - 400 && avgCalsPerDay > 0) {
      insights.push({
        title: "You're eating below your target",
        body: `Average ${Math.round(avgCalsPerDay)} kcal/day vs target ${target}. Make sure you're fueling enough.`,
        severity: "info",
      });
    }
    if (carbsPctOfCals > 0.6) {
      insights.push({
        title: "Carb-heavy diet",
        body: `Carbs make up ${Math.round(carbsPctOfCals * 100)}% of your calories. Balance with protein and healthy fats.`,
        severity: "info",
      });
    }
    insights.push({
      title: `Average daily intake`,
      body: `${Math.round(avgCalsPerDay)} kcal · ${Math.round(avgProteinPerDay)}g protein over ${daysAnalyzed} day${daysAnalyzed === 1 ? "" : "s"}.`,
      severity: "info",
    });
  }

  res.json({
    daysAnalyzed,
    insights,
    byHour: Array.from(byHour.values()).map((h) => ({
      hour: h.hour,
      calories: Math.round(h.calories),
      sugar: +h.sugar.toFixed(1),
    })),
    byMealType: Array.from(byMealType.values()).map((b) => ({
      mealType: b.mealType,
      calories: Math.round(b.calories),
      count: b.count,
    })),
  });
});

export default router;
