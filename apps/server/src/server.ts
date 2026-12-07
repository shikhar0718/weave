import pino from "pino";
import { createApp } from "./app.js";

const portValue = process.env.PORT;

if (!portValue) {
  throw new Error("PORT is required. Set it in apps/server/.env (see .env.example).");
}

const port = Number(portValue);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`PORT must be a valid TCP port, got: ${portValue}`);
}

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });

const server = createApp().listen(port, () => {
  logger.info({ port }, "weave-server listening");
});

function shutdown(): void {
  server.close(() => {
    logger.info("weave-server stopped");
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
