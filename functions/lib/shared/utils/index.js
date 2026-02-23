"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimitError = exports.NotFoundError = exports.ForbiddenError = exports.UnauthorizedError = exports.ValidationError = exports.AppError = void 0;
exports.sleep = sleep;
exports.sanitizeForLog = sanitizeForLog;
exports.paginate = paginate;
exports.buildErrorResponse = buildErrorResponse;
const constants_1 = require("../constants");
// ─── Custom Error Classes ─────────────────────────────────────────────────────
class AppError extends Error {
    constructor(statusCode, message, code, details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.name = "AppError";
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(message, details) {
        super(constants_1.HTTP_STATUS.BAD_REQUEST, message, "VALIDATION_ERROR", details);
        this.name = "ValidationError";
    }
}
exports.ValidationError = ValidationError;
class UnauthorizedError extends AppError {
    constructor(message = "Unauthorized") {
        super(constants_1.HTTP_STATUS.UNAUTHORIZED, message, "UNAUTHORIZED");
        this.name = "UnauthorizedError";
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends AppError {
    constructor(message = "Forbidden") {
        super(constants_1.HTTP_STATUS.FORBIDDEN, message, "FORBIDDEN");
        this.name = "ForbiddenError";
    }
}
exports.ForbiddenError = ForbiddenError;
class NotFoundError extends AppError {
    constructor(resource) {
        super(constants_1.HTTP_STATUS.NOT_FOUND, `${resource} not found`, "NOT_FOUND");
        this.name = "NotFoundError";
    }
}
exports.NotFoundError = NotFoundError;
class RateLimitError extends AppError {
    constructor() {
        super(constants_1.HTTP_STATUS.TOO_MANY_REQUESTS, "Too many requests", "RATE_LIMIT_EXCEEDED");
        this.name = "RateLimitError";
    }
}
exports.RateLimitError = RateLimitError;
// ─── Utility Functions ────────────────────────────────────────────────────────
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function sanitizeForLog(obj) {
    const REDACTED_KEYS = ["password", "token", "secret", "apiKey", "authorization"];
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => REDACTED_KEYS.some((rk) => k.toLowerCase().includes(rk)) ? [k, "[REDACTED]"] : [k, v]));
}
function paginate(items, cursor) {
    // Utility for in-memory pagination (Firestore pagination is handled in repositories)
    return { items };
}
function buildErrorResponse(error) {
    if (error instanceof AppError) {
        return {
            success: false,
            error: { code: error.code ?? "ERROR", message: error.message, details: error.details },
        };
    }
    return {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
    };
}
//# sourceMappingURL=index.js.map