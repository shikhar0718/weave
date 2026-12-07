import pino from "pino";
import { createApp } from "./app.js";
import { env } from "./common/config/env.js";

const logger = pino({ level: env.LOG_LEVEL });

const server = createApp().listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "weave-server listening");
});

function shutdown(): void {
  server.close(() => {
    logger.info("weave-server stopped");
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
