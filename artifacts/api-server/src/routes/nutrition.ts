import { Router, type IRouter } from "express";
import { and, eq, gte, lt } from "drizzle-orm";
import { db, mealsTable } from "@workspace/db";
import { requireAuth, type AuthedRequest } from "../lib/auth";

const router: IRouter = Router();

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

router.get("/nutrition/today", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const start = startOfDay(new Date());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const rows = await db
    .select()
    .from(mealsTable)
    .where(
      and(
        eq(mealsTable.userId, req.user!.id),
        gte(mealsTable.eatenAt, start),
        lt(mealsTable.eatenAt, end),
      ),
    );
  let calories = 0,
    protein = 0,
    carbs = 0,
    fat = 0;
  const buckets = new Map<string, { mealType: string; calories: number; count: number }>();
  for (const r of rows) {
    calories += r.calories;
    protein += r.protein;
    carbs += r.carbs;
    fat += r.fat;
    const key = r.mealType;
    if (!buckets.has(key)) buckets.set(key, { mealType: key, calories: 0, count: 0 });
    const b = buckets.get(key)!;
    b.calories += r.calories;
    b.count += 1;
  }
  const target = req.user!.targetCalories ?? 2000;
  res.json({
    date: start.toISOString().substring(0, 10),
    calories: Math.round(calories),
    protein: +protein.toFixed(1),
    carbs: +carbs.toFixed(1),
    fat: +fat.toFixed(1),
    targetCalories: target,
    remainingCalories: Math.round(target - calories),
    mealCount: rows.length,
    byMealType: Array.from(buckets.values()),
  });
});

router.get("/nutrition/week", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const today = startOfDay(new Date());
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - 6);
  const rows = await db
    .select()
    .from(mealsTable)
    .where(
      and(
        eq(mealsTable.userId, req.user!.id),
        gte(mealsTable.eatenAt, weekStart),
      ),
    );
  const days = new Map<string, { date: string; calories: number; protein: number; carbs: number; fat: number }>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().substring(0, 10);
    days.set(key, { date: key, calories: 0, protein: 0, carbs: 0, fat: 0 });
  }
  for (const r of rows) {
    const key = startOfDay(r.eatenAt).toISOString().substring(0, 10);
    const day = days.get(key);
    if (!day) continue;
    day.calories += r.calories;
    day.protein += r.protein;
    day.carbs += r.carbs;
    day.fat += r.fat;
  }
  const out = Array.from(days.values()).map((d) => ({
    date: d.date,
    calories: Math.round(d.calories),
    protein: +d.protein.toFixed(1),
    carbs: +d.carbs.toFixed(1),
    fat: +d.fat.toFixed(1),
  }));
  res.json(out);
});

export default router;
