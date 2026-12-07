import type { ErrorRequestHandler } from "express";
import { createApiError, ErrorCode } from "@weave/shared";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const requestId = res.locals.requestId as string | undefined;
  const isBadJson = err instanceof SyntaxError;
  const code = isBadJson ? ErrorCode.VALIDATION_ERROR : ErrorCode.INTERNAL_ERROR;
  const message = isBadJson ? "Malformed JSON body" : "Internal server error";

  res.status(isBadJson ? 400 : 500).json(createApiError(code, message, { requestId }));
};
