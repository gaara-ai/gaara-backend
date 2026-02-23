import { logger as fbLogger } from "firebase-functions";

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogPayload {
  message: string;
  [key: string]: unknown;
}

function log(level: LogLevel, payload: LogPayload): void {
  const entry = {
    severity: level.toUpperCase(),
    timestamp: new Date().toISOString(),
    ...payload,
  };

  // Structured JSON logging — consumed by Cloud Logging
  switch (level) {
    case "debug":
    case "info":
      fbLogger.info(entry);
      break;
    case "warn":
      fbLogger.warn(entry);
      break;
    case "error":
      fbLogger.error(entry);
      break;
  }
}

export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => log("debug", { message, ...meta }),
  info: (message: string, meta?: Record<string, unknown>) => log("info", { message, ...meta }),
  warn: (message: string, meta?: Record<string, unknown>) => log("warn", { message, ...meta }),
  error: (message: string, meta?: Record<string, unknown>) => log("error", { message, ...meta }),
  time: (label: string) => ({ end: () => logger.debug(`[TIMER] ${label} completed`) }),
};
