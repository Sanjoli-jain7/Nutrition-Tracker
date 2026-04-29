import { Router, type IRouter } from "express";
import { SearchFoodsQueryParams } from "@workspace/api-zod";
import { searchFoods } from "../lib/foodDatabase";

const router: IRouter = Router();

router.get("/foods/search", async (req, res): Promise<void> => {
  const params = SearchFoodsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const results = searchFoods(params.data.q);
  res.json(
    results.map((f) => ({
      name: f.name,
      caloriesPer100g: f.caloriesPer100g,
      proteinPer100g: f.proteinPer100g,
      carbsPer100g: f.carbsPer100g,
      fatPer100g: f.fatPer100g,
      defaultServingG: f.defaultServingG,
      category: f.category,
    })),
  );
});

export default router;
