export const API_PREFIX = "/api/v1" as const;

export interface HealthResponse {
  ok: boolean;
  service: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
}
