export const COLLECTIONS = {
  USERS: "users",
  JOURNALS: "journals",
  RECOMMENDATIONS: "recommendations",
  SESSIONS: "sessions",
  HABITS: "habits",
  ANALYTICS: "analytics",
  RATE_LIMITS: "rateLimits",
} as const;

export const ROLES = {
  USER: "user",
  ADMIN: "admin",
  MODERATOR: "moderator",
} as const;

export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;
