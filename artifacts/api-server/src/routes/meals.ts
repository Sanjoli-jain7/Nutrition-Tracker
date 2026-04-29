import { Router, type IRouter } from "express";
import { and, eq, gte, lt, desc } from "drizzle-orm";
import { db, mealsTable } from "@workspace/db";
import { AddMealBody, ListMealsQueryParams, DeleteMealParams } from "@workspace/api-zod";
import { requireAuth, type AuthedRequest } from "../lib/auth";
import { findFoodByName, computeNutrition } from "../lib/foodDatabase";

const router: IRouter = Router();

function dayBoundsFromDate(dateStr: string | undefined): { start: Date; end: Date } {
  const base = dateStr ? new Date(dateStr) : new Date();
  const start = new Date(base);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

router.get("/meals", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const params = ListMealsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { start, end } = dayBoundsFromDate(params.data.date);
  const rows = await db
    .select()
    .from(mealsTable)
    .where(
      and(
        eq(mealsTable.userId, req.user!.id),
        gte(mealsTable.eatenAt, start),
        lt(mealsTable.eatenAt, end),
      ),
    )
    .orderBy(desc(mealsTable.eatenAt))
    .limit(params.data.limit ?? 200);
  res.json(rows);
});

router.post("/meals", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const parsed = AddMealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const food = findFoodByName(parsed.data.foodName);
  let nutrition: { calories: number; protein: number; carbs: number; fat: number; sugar: number };
  let displayName: string;
  if (food) {
    nutrition = computeNutrition(food, parsed.data.quantityG);
    displayName = food.name;
  } else {
    // Unknown food: fall back to a rough average density (~150 kcal / 100g).
    const factor = parsed.data.quantityG / 100;
    nutrition = {
      calories: Math.round(150 * factor),
      protein: +(5 * factor).toFixed(1),
      carbs: +(20 * factor).toFixed(1),
      fat: +(5 * factor).toFixed(1),
      sugar: +(2 * factor).toFixed(1),
    };
    displayName = parsed.data.foodName;
  }
  const [meal] = await db
    .insert(mealsTable)
    .values({
      userId: req.user!.id,
      foodName: displayName,
      quantityG: parsed.data.quantityG,
      calories: nutrition.calories,
      protein: nutrition.protein,
      carbs: nutrition.carbs,
      fat: nutrition.fat,
      sugar: nutrition.sugar,
      mealType: parsed.data.mealType ?? "snack",
    })
    .returning();
  if (!meal) {
    res.status(500).json({ error: "Could not save meal" });
    return;
  }
  res.status(201).json(meal);
});

router.delete("/meals/:id", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const params = DeleteMealParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [meal] = await db
    .delete(mealsTable)
    .where(
      and(
        eq(mealsTable.id, params.data.id),
        eq(mealsTable.userId, req.user!.id),
      ),
    )
    .returning();
  if (!meal) {
    res.status(404).json({ error: "Meal not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
