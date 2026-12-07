import pino from "pino";
import { createApp } from "./app.js";
import { env } from "./common/config/env.js";
import { disconnectDatabase } from "./common/database/index.js";

const logger = pino({ level: env.LOG_LEVEL });

const server = createApp({ corsOrigin: env.CORS_ORIGIN }).listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "weave-server listening");
});

let isShuttingDown = false;

function shutdown(): void {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  const forceExitTimer = setTimeout(() => {
    logger.error("forced shutdown after timeout");
    process.exit(1);
  }, 5000);
  forceExitTimer.unref();

  server.close(async () => {
    try {
      await disconnectDatabase();
      clearTimeout(forceExitTimer);
      logger.info("weave-server stopped");
      process.exit(0);
    } catch (error) {
      clearTimeout(forceExitTimer);
      logger.error({ err: error }, "error disconnecting database during shutdown");
      process.exit(1);
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
