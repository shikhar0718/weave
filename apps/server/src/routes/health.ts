import { API_PREFIX, type HealthResponse } from "@weave/shared";
import { Router } from "express";

export const healthPath = `${API_PREFIX}/health`;

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const body: HealthResponse = {
    ok: true,
    service: "weave-server",
    timestamp: new Date().toISOString(),
  };

  res.status(200).json(body);
});
