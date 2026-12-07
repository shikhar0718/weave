import { randomUUID } from "node:crypto";
import type { ErrorRequestHandler } from "express";
import { createApiError, ErrorCode } from "@weave/shared";

interface HandledError extends Error {
  status?: number;
  type?: string;
}

/** Build a consistent `{ error: { code, message, ... } }` response for every failure. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : randomUUID();
  const error = err as HandledError;

  let status = 500;
  let code: ErrorCode = ErrorCode.INTERNAL_ERROR;
  let message = "Internal server error";

  if (typeof error.status === "number" && error.status >= 400 && error.status < 500) {
    status = error.status;
    code = status === 404 ? ErrorCode.NOT_FOUND : ErrorCode.VALIDATION_ERROR;
    message = error.message || "Request failed";
  } else if (error.type === "entity.parse.failed" || error instanceof SyntaxError) {
    status = 400;
    code = ErrorCode.VALIDATION_ERROR;
    message = "Malformed JSON body";
  }

  if (status >= 500) {
    (req as { log?: { error: (obj: unknown, msg: string) => void } }).log?.error(
      { err, requestId },
      message,
    );
  }

  res.status(status).json(createApiError(code, message, { requestId }));
};
