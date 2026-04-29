import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import mealsRouter from "./meals";
import foodsRouter from "./foods";
import nutritionRouter from "./nutrition";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profileRouter);
router.use(mealsRouter);
router.use(foodsRouter);
router.use(nutritionRouter);
router.use(aiRouter);

export default router;
