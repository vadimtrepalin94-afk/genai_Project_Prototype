import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analysisRouter from "./analysis";
import importsRouter from "./imports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analysisRouter);
router.use(importsRouter);

export default router;
