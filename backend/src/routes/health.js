import { Router } from "express";
import { getHealthStatus } from "../services/healthService.js";

const healthRouter = Router();

export function createHealthRouter(env) {
  healthRouter.get("/", async (_req, res, next) => {
    try {
      const payload = await getHealthStatus(env);
      return res.json(payload);
    } catch (error) {
      next(error);
    }
  });

  return healthRouter;
}
