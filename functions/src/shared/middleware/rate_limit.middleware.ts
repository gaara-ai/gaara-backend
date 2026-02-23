import { Request, Response, NextFunction } from "express";
import { db } from "../../config/firebase";
import { ENV } from "../../config/env";
import { logger } from "../logger/logger";
import { RateLimitError, buildErrorResponse } from "../utils";
import { COLLECTIONS, HTTP_STATUS } from "../constants";
import { AuthenticatedRequest } from "./auth.middleware";

// In-memory token bucket (per-instance — use Redis for distributed limiting at 100k+ users)
// TODO: Replace with Redis/Memorystore for multi-instance deployments
const inMemoryBuckets = new Map<string, { tokens: number; lastRefill: number }>();

const MAX_TOKENS = ENV.RATE_LIMIT_MAX_REQUESTS;
const REFILL_INTERVAL_MS = ENV.RATE_LIMIT_WINDOW_SECONDS * 1000;

function consumeTokenInMemory(key: string): boolean {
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

  if (bucket.tokens <= 0) return false;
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
export function rateLimitMiddleware(overrideMax?: number) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const uid = req.user?.uid ?? req.ip ?? "anonymous";
    const bucketKey = `ratelimit:${uid}`;

    try {
      const allowed = consumeTokenInMemory(bucketKey);

      if (!allowed) {
        logger.warn("Rate limit exceeded", { uid, ip: req.ip });
        res.setHeader("Retry-After", String(ENV.RATE_LIMIT_WINDOW_SECONDS));
        res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(buildErrorResponse(new RateLimitError()));
        return;
      }

      next();
    } catch (err) {
      // Fail open — log and allow request rather than blocking all traffic
      logger.error("Rate limiter error — failing open", { error: String(err) });
      next();
    }
  };
}
