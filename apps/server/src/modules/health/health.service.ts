import type { HealthResponse, ReadinessResponse } from "@weave/shared";
import { checkDatabaseHealth } from "../../common/database/index.js";

export function getHealthPayload(): HealthResponse {
  return {
    ok: true,
    service: "weave-server",
    timestamp: new Date().toISOString(),
  };
}

export async function getReadinessPayload(): Promise<ReadinessResponse> {
  const isHealthy = await checkDatabaseHealth();

  return {
    ok: isHealthy,
    service: "weave-server",
    database: isHealthy ? "up" : "down",
    timestamp: new Date().toISOString(),
  };
}
