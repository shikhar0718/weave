import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express, type Request } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { API_PREFIX } from "@weave/shared";
import { errorHandler, notFoundHandler } from "./common/middleware/index.js";
import { healthRouter } from "./modules/health/index.js";

export interface AppOptions {
  logLevel?: string;
  corsOrigin?: string | string[];
}

function resolveCorsOrigin(corsOrigin?: string | string[]): boolean | string[] {
  if (Array.isArray(corsOrigin)) {
    const origins = corsOrigin.map((o) => o.trim()).filter(Boolean);
    return origins.length > 0 ? origins : false;
  }

  if (typeof corsOrigin === "string") {
    const origins = corsOrigin
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);
    return origins.length > 0 ? origins : false;
  }

  return process.env.NODE_ENV === "production" ? false : true;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: resolveCorsOrigin(options.corsOrigin), credentials: true }));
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

  app.use(`${API_PREFIX}/health`, healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
