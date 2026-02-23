import { logger } from "../../shared/logger/logger";
import { AppError } from "../../shared/utils";
import { COLLECTIONS } from "../../shared/constants";
import { AdminRepository } from "./admin.repository";
import {
  AdminStats,
  PaginatedUsers,
  SetRolePayload,
  BanUserPayload,
} from "./admin.types";

export class AdminService {
  constructor(private readonly repo: AdminRepository) {}

  async listUsers(limit = 100, pageToken?: string): Promise<PaginatedUsers> {
    return this.repo.listUsers(limit, pageToken);
  }

  async setRole(payload: SetRolePayload): Promise<void> {
    const allowed = ["user", "admin", "moderator"];
    if (!allowed.includes(payload.role)) {
      throw new AppError(400, `Invalid role: ${payload.role}`, "INVALID_ROLE");
    }
    await this.repo.setUserRole(payload.uid, payload.role);
    logger.info("Admin: role updated", { uid: payload.uid, role: payload.role });
  }

  async banUser(payload: BanUserPayload): Promise<void> {
    await this.repo.disableUser(payload.uid);
    logger.info("Admin: user banned", { uid: payload.uid, reason: payload.reason });
  }

  async unbanUser(uid: string): Promise<void> {
    await this.repo.enableUser(uid);
    logger.info("Admin: user unbanned", { uid });
  }

  async deleteUser(uid: string): Promise<void> {
    await this.repo.deleteUser(uid);
    logger.info("Admin: user deleted", { uid });
  }

  /**
   * Aggregate platform-wide stats.
   * For large deployments, cache this result in Redis or a scheduled job.
   */
  async getPlatformStats(): Promise<AdminStats> {
    const [totalUsers, totalJournals, totalHabitLogs] = await Promise.all([
      this.repo.countCollection(COLLECTIONS.USERS),
      this.repo.countCollection(COLLECTIONS.JOURNALS),
      this.repo.countCollection(COLLECTIONS.HABITS),
    ]);

    // Active users: approximate via Auth listing (for production, use Analytics/BigQuery)
    const { users } = await this.repo.listUsers(1000);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeUsersLast7Days = users.filter(
      (u) => u.createdAt.toDate().getTime() > sevenDaysAgo
    ).length;

    return {
      totalUsers,
      activeUsersLast7Days,
      totalJournals,
      totalHabitLogs,
    };
  }
}

export const adminService = new AdminService(adminRepository);

import { adminRepository } from "./admin.repository";