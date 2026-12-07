export const API_PREFIX = "/api/v1" as const;

export interface HealthResponse {
  ok: boolean;
  service: string;
  timestamp: string;
}

export interface ReadinessResponse {
  ok: boolean;
  service: string;
  database: "up" | "down";
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}
