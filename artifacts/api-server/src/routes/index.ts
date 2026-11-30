import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analysisRouter from "./analysis";
import importsRouter from "./imports";
import learningRouter from "./learning";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analysisRouter);
router.use(importsRouter);
router.use("/learning", learningRouter);

export default router;
