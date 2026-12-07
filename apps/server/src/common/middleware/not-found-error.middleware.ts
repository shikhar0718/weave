import type { RequestHandler } from "express";
import { createApiError, ErrorCode } from "@weave/shared";

export const notFoundHandler: RequestHandler = (_req, res) => {
  const requestId = res.locals.requestId as string | undefined;

  res.status(404).json(createApiError(ErrorCode.NOT_FOUND, "Route not found", { requestId }));
};
