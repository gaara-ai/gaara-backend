"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
exports.requireRole = requireRole;
const firebase_1 = require("../../config/firebase");
const logger_1 = require("../logger/logger");
const utils_1 = require("../utils");
const constants_1 = require("../constants");
/**
 * Validates Firebase Bearer token and attaches user info to request.
 * Role is stored in Firebase custom claims: { role: "user" | "admin" | "moderator" }
 */
async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        res.status(constants_1.HTTP_STATUS.UNAUTHORIZED).json((0, utils_1.buildErrorResponse)(new utils_1.UnauthorizedError()));
        return;
    }
    const token = authHeader.split("Bearer ")[1];
    try {
        const decoded = await firebase_1.auth.verifyIdToken(token, true /* checkRevoked */);
        req.user = {
            uid: decoded.uid,
            email: decoded.email,
            role: decoded["role"] ?? constants_1.ROLES.USER,
            emailVerified: decoded.email_verified ?? false,
        };
        logger_1.logger.debug("Auth token verified", { uid: decoded.uid, role: req.user.role });
        next();
    }
    catch (err) {
        logger_1.logger.warn("Auth token verification failed", { error: String(err) });
        res.status(constants_1.HTTP_STATUS.UNAUTHORIZED).json((0, utils_1.buildErrorResponse)(new utils_1.UnauthorizedError("Invalid or expired token")));
    }
}
/**
 * Role-based access control middleware factory.
 * Usage: requireRole("admin")
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(constants_1.HTTP_STATUS.UNAUTHORIZED).json((0, utils_1.buildErrorResponse)(new utils_1.UnauthorizedError()));
            return;
        }
        if (!roles.includes(req.user.role)) {
            res.status(constants_1.HTTP_STATUS.FORBIDDEN).json((0, utils_1.buildErrorResponse)(new utils_1.ForbiddenError("Insufficient permissions")));
            return;
        }
        next();
    };
}
//# sourceMappingURL=auth.middleware.js.map