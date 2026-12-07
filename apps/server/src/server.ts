import pino from "pino";
import { createApp } from "./app.js";
import { env } from "./common/config/env.js";
import { disconnectDatabase } from "./common/database/index.js";

const logger = pino({ level: env.LOG_LEVEL });

const server = createApp().listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "weave-server listening");
});

function shutdown(): void {
  server.close(async () => {
    try {
      await disconnectDatabase();
      logger.info("weave-server stopped");
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, "error disconnecting database during shutdown");
      process.exit(1);
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
