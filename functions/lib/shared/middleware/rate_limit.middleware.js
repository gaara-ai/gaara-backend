"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimitMiddleware = rateLimitMiddleware;
const env_1 = require("../../config/env");
const logger_1 = require("../logger/logger");
const utils_1 = require("../utils");
const constants_1 = require("../constants");
// In-memory token bucket (per-instance — use Redis for distributed limiting at 100k+ users)
// TODO: Replace with Redis/Memorystore for multi-instance deployments
const inMemoryBuckets = new Map();
const MAX_TOKENS = env_1.ENV.RATE_LIMIT_MAX_REQUESTS;
const REFILL_INTERVAL_MS = env_1.ENV.RATE_LIMIT_WINDOW_SECONDS * 1000;
function consumeTokenInMemory(key) {
    const now = Date.now();
    let bucket = inMemoryBuckets.get(key);
    if (!bucket) {
        bucket = { tokens: MAX_TOKENS - 1, lastRefill: now };
        inMemoryBuckets.set(key, bucket);
        return true;
    }
    // Refill tokens proportionally to elapsed time
    const elapsed = now - bucket.lastRefill;
    if (elapsed >= REFILL_INTERVAL_MS) {
        bucket.tokens = MAX_TOKENS;
        bucket.lastRefill = now;
    }
    if (bucket.tokens <= 0)
        return false;
    bucket.tokens--;
    return true;
}
/**
 * Token-bucket rate limiter.
 * Primary: in-memory per Cloud Function instance.
 * Fallback: Firestore-backed (for cross-instance consistency — enable for strict limits).
 *
 * For 100k+ users: replace in-memory with Redis via Cloud Memorystore.
 */
function rateLimitMiddleware(overrideMax) {
    return async (req, res, next) => {
        const uid = req.user?.uid ?? req.ip ?? "anonymous";
        const bucketKey = `ratelimit:${uid}`;
        try {
            const allowed = consumeTokenInMemory(bucketKey);
            if (!allowed) {
                logger_1.logger.warn("Rate limit exceeded", { uid, ip: req.ip });
                res.setHeader("Retry-After", String(env_1.ENV.RATE_LIMIT_WINDOW_SECONDS));
                res.status(constants_1.HTTP_STATUS.TOO_MANY_REQUESTS).json((0, utils_1.buildErrorResponse)(new utils_1.RateLimitError()));
                return;
            }
            next();
        }
        catch (err) {
            // Fail open — log and allow request rather than blocking all traffic
            logger_1.logger.error("Rate limiter error — failing open", { error: String(err) });
            next();
        }
    };
}
//# sourceMappingURL=rate_limit.middleware.js.map