import type { HealthResponse } from "@weave/shared";

export function getHealthPayload(): HealthResponse {
  return {
    ok: true,
    service: "weave-server",
    timestamp: new Date().toISOString(),
  };
}
