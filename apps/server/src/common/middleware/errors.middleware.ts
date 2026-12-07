import type { ErrorRequestHandler, Request } from "express";
import { createApiError, ErrorCode } from "@weave/shared";

interface BodyParserError {
  type?: string;
  status?: number;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const requestId = res.locals.requestId as string | undefined;
  const parserErr = typeof err === "object" && err !== null ? (err as BodyParserError) : undefined;

  const isBadJson =
    err instanceof SyntaxError &&
    (parserErr?.type === "entity.parse.failed" || ("body" in err && parserErr?.status === 400));

  if (isBadJson) {
    res
      .status(400)
      .json(createApiError(ErrorCode.VALIDATION_ERROR, "Malformed JSON body", { requestId }));
    return;
  }

  if (parserErr?.type === "entity.too.large" || parserErr?.status === 413) {
    res
      .status(413)
      .json(createApiError(ErrorCode.VALIDATION_ERROR, "Request payload too large", { requestId }));
    return;
  }

  const logger = (req as Request & { log?: { error: (obj: unknown, msg: string) => void } }).log;
  logger?.error({ err, requestId }, "unhandled request error");

  res
    .status(500)
    .json(createApiError(ErrorCode.INTERNAL_ERROR, "Internal server error", { requestId }));
};
