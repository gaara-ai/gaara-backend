"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminService = exports.AdminService = void 0;
const logger_1 = require("../../shared/logger/logger");
const utils_1 = require("../../shared/utils");
const constants_1 = require("../../shared/constants");
class AdminService {
    constructor(repo) {
        this.repo = repo;
    }
    async listUsers(limit = 100, pageToken) {
        return this.repo.listUsers(limit, pageToken);
    }
    async setRole(payload) {
        const allowed = ["user", "admin", "moderator"];
        if (!allowed.includes(payload.role)) {
            throw new utils_1.AppError(400, `Invalid role: ${payload.role}`, "INVALID_ROLE");
        }
        await this.repo.setUserRole(payload.uid, payload.role);
        logger_1.logger.info("Admin: role updated", { uid: payload.uid, role: payload.role });
    }
    async banUser(payload) {
        await this.repo.disableUser(payload.uid);
        logger_1.logger.info("Admin: user banned", { uid: payload.uid, reason: payload.reason });
    }
    async unbanUser(uid) {
        await this.repo.enableUser(uid);
        logger_1.logger.info("Admin: user unbanned", { uid });
    }
    async deleteUser(uid) {
        await this.repo.deleteUser(uid);
        logger_1.logger.info("Admin: user deleted", { uid });
    }
    /**
     * Aggregate platform-wide stats.
     * For large deployments, cache this result in Redis or a scheduled job.
     */
    async getPlatformStats() {
        const [totalUsers, totalJournals, totalHabitLogs] = await Promise.all([
            this.repo.countCollection(constants_1.COLLECTIONS.USERS),
            this.repo.countCollection(constants_1.COLLECTIONS.JOURNALS),
            this.repo.countCollection(constants_1.COLLECTIONS.HABITS),
        ]);
        // Active users: approximate via Auth listing (for production, use Analytics/BigQuery)
        const { users } = await this.repo.listUsers(1000);
        const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const activeUsersLast7Days = users.filter((u) => u.createdAt.toDate().getTime() > sevenDaysAgo).length;
        return {
            totalUsers,
            activeUsersLast7Days,
            totalJournals,
            totalHabitLogs,
        };
    }
}
exports.AdminService = AdminService;
exports.adminService = new AdminService(admin_repository_1.adminRepository);
const admin_repository_1 = require("./admin.repository");
//# sourceMappingURL=admin.service.js.map