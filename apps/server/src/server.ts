import pino from "pino";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3001);
const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const app = createApp();

const server = app.listen(port, () => {
  logger.info({ port }, "weave-server listening");
});

function shutdown(): void {
  server.close(() => {
    logger.info("weave-server stopped");
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
