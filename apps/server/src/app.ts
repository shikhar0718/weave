import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express, type Request } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { createApiError, ErrorCode } from "@weave/shared";
import { errorHandler } from "./middleware/error-handler.js";
import { healthPath, healthRouter } from "./routes/health.js";

export interface AppOptions {
  logLevel?: string;
}

/** Express app factory so integration tests can import it directly. */
export function createApp(options: AppOptions = {}): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use((req, res, next) => {
    const requestId = randomUUID();
    res.locals.requestId = requestId;
    (req as Request & { id?: string }).id = requestId;
    next();
  });
  app.use(
    pinoHttp({
      level: options.logLevel ?? process.env.LOG_LEVEL ?? "info",
      genReqId: (req) => (req as Request & { id: string }).id,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.use(healthPath, healthRouter);

  app.use((_req, res) => {
    const requestId = res.locals.requestId as string | undefined;
    res.status(404).json(createApiError(ErrorCode.NOT_FOUND, "Route not found", { requestId }));
  });
  app.use(errorHandler);

  return app;
}
