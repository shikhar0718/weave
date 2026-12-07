import type { Request, Response } from "express";
import { getHealthPayload, getReadinessPayload } from "./health.service.js";

export function getHealth(_req: Request, res: Response): void {
  res.status(200).json(getHealthPayload());
}

export async function getReadiness(_req: Request, res: Response): Promise<void> {
  const payload = await getReadinessPayload();
  res.status(payload.ok ? 200 : 503).json(payload);
}
