"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const firebase_1 = require("../../config/firebase");
const logger_1 = require("../../shared/logger/logger");
class AuthService {
    constructor(repo) {
        this.repo = repo;
    }
    async onUserCreated(payload) {
        logger_1.logger.info("Creating user profile", { uid: payload.uid });
        const profile = await this.repo.createUser(payload);
        // Set default custom claims (role: user)
        await firebase_1.auth.setCustomUserClaims(payload.uid, { role: "user" });
        logger_1.logger.info("User profile created", { uid: payload.uid });
        return profile;
    }
    async promoteToAdmin(uid) {
        await this.repo.setUserRole(uid, "admin");
        await firebase_1.auth.setCustomUserClaims(uid, { role: "admin" });
        logger_1.logger.info("User promoted to admin", { uid });
    }
    async getUserProfile(uid) {
        return this.repo.getUserById(uid);
    }
    /**
     * Role-based check helper.
     * Use in controllers after authMiddleware attaches req.user.
     */
    static hasRole(userRole, requiredRole) {
        const hierarchy = { user: 1, moderator: 2, admin: 3 };
        return (hierarchy[userRole] ?? 0) >= (hierarchy[requiredRole] ?? 99);
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService(
// DI: inject repository
new (require("./auth.repository").AuthRepository)());
//# sourceMappingURL=auth.service.js.map