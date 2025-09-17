import { Router } from "express";
import { getTest, healthCheck } from "../controllers/healthCheck.controller.js";

const healthRouter = Router();

healthRouter.get("/", healthCheck);
healthRouter.get("/gettest", getTest);

export { healthRouter };
