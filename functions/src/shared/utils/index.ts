import { HTTP_STATUS } from "../constants";

// ─── Custom Error Classes ─────────────────────────────────────────────────────

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(HTTP_STATUS.BAD_REQUEST, message, "VALIDATION_ERROR", details);
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(HTTP_STATUS.UNAUTHORIZED, message, "UNAUTHORIZED");
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(HTTP_STATUS.FORBIDDEN, message, "FORBIDDEN");
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(HTTP_STATUS.NOT_FOUND, `${resource} not found`, "NOT_FOUND");
    this.name = "NotFoundError";
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super(HTTP_STATUS.TOO_MANY_REQUESTS, "Too many requests", "RATE_LIMIT_EXCEEDED");
    this.name = "RateLimitError";
  }
}

// ─── Utility Functions ────────────────────────────────────────────────────────

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function sanitizeForLog(obj: Record<string, unknown>): Record<string, unknown> {
  const REDACTED_KEYS = ["password", "token", "secret", "apiKey", "authorization"];
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) =>
      REDACTED_KEYS.some((rk) => k.toLowerCase().includes(rk)) ? [k, "[REDACTED]"] : [k, v]
    )
  );
}

export function paginate<T>(items: T[], cursor?: string): { items: T[]; nextCursor?: string } {
  // Utility for in-memory pagination (Firestore pagination is handled in repositories)
  return { items };
}

export function buildErrorResponse(error: unknown): {
  success: false;
  error: { code: string; message: string; details?: unknown };
} {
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
