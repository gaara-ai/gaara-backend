"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
const firebase_functions_1 = require("firebase-functions");
function log(level, payload) {
    const entry = {
        severity: level.toUpperCase(),
        timestamp: new Date().toISOString(),
        ...payload,
    };
    // Structured JSON logging — consumed by Cloud Logging
    switch (level) {
        case "debug":
        case "info":
            firebase_functions_1.logger.info(entry);
            break;
        case "warn":
            firebase_functions_1.logger.warn(entry);
            break;
        case "error":
            firebase_functions_1.logger.error(entry);
            break;
    }
}
exports.logger = {
    debug: (message, meta) => log("debug", { message, ...meta }),
    info: (message, meta) => log("info", { message, ...meta }),
    warn: (message, meta) => log("warn", { message, ...meta }),
    error: (message, meta) => log("error", { message, ...meta }),
    time: (label) => ({ end: () => exports.logger.debug(`[TIMER] ${label} completed`) }),
};
//# sourceMappingURL=logger.js.map