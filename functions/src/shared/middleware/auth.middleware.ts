import { Request, Response, NextFunction } from "express";
import { auth } from "../../config/firebase";
import { logger } from "../logger/logger";
import { UnauthorizedError, ForbiddenError, buildErrorResponse } from "../utils";
import { ROLES, HTTP_STATUS } from "../constants";

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    role: string;
    emailVerified: boolean;
  };
}

/**
 * Validates Firebase Bearer token and attaches user info to request.
 * Role is stored in Firebase custom claims: { role: "user" | "admin" | "moderator" }
 */
export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(buildErrorResponse(new UnauthorizedError()));
    return;
  }

  const token = authHeader.split("Bearer ")[1];

  try {
    const decoded = await auth.verifyIdToken(token, true /* checkRevoked */);

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      role: (decoded["role"] as string) ?? ROLES.USER,
      emailVerified: decoded.email_verified ?? false,
    };

    logger.debug("Auth token verified", { uid: decoded.uid, role: req.user.role });
    next();
  } catch (err) {
    logger.warn("Auth token verification failed", { error: String(err) });
    res.status(HTTP_STATUS.UNAUTHORIZED).json(buildErrorResponse(new UnauthorizedError("Invalid or expired token")));
  }
}

/**
 * Role-based access control middleware factory.
 * Usage: requireRole("admin")
 */
export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json(buildErrorResponse(new UnauthorizedError()));
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(HTTP_STATUS.FORBIDDEN).json(buildErrorResponse(new ForbiddenError("Insufficient permissions")));
      return;
    }
    next();
  };
}
