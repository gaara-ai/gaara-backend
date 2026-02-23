"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HTTP_STATUS = exports.PAGINATION = exports.ROLES = exports.COLLECTIONS = void 0;
exports.COLLECTIONS = {
    USERS: "users",
    JOURNALS: "journals",
    RECOMMENDATIONS: "recommendations",
    SESSIONS: "sessions",
    HABITS: "habits",
    ANALYTICS: "analytics",
    RATE_LIMITS: "rateLimits",
};
exports.ROLES = {
    USER: "user",
    ADMIN: "admin",
    MODERATOR: "moderator",
};
exports.PAGINATION = {
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
};
exports.HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
};
//# sourceMappingURL=index.js.map