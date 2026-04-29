import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { UpdateProfileBody } from "@workspace/api-zod";
import { requireAuth, publicUser, type AuthedRequest } from "../lib/auth";
import { getTargetCalories } from "../lib/mlModel";

const router: IRouter = Router();

router.patch("/profile", requireAuth, async (req: AuthedRequest, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates = { ...parsed.data } as Record<string, unknown>;

  // If we have enough info, recompute the target calories using the ML model.
  const merged = { ...req.user!, ...parsed.data };
  if (
    merged.age &&
    merged.weightKg &&
    merged.heightCm &&
    merged.gender &&
    merged.activityLevel
  ) {
    updates["targetCalories"] = getTargetCalories({
      age: merged.age,
      weightKg: merged.weightKg,
      heightCm: merged.heightCm,
      gender: merged.gender,
      activityLevel: merged.activityLevel,
      goal: merged.goal ?? undefined,
    });
  }

  const [user] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, req.user!.id))
    .returning();
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(publicUser(user));
});

export default router;
