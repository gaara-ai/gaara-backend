import { auth } from "../../config/firebase";
import { logger } from "../../shared/logger/logger";
import { AuthRepository } from "./auth.repository";
import { UserProfile, CreateUserPayload } from "./auth.types";

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  async onUserCreated(payload: CreateUserPayload): Promise<UserProfile> {
    logger.info("Creating user profile", { uid: payload.uid });
    const profile = await this.repo.createUser(payload);

    // Set default custom claims (role: user)
    await auth.setCustomUserClaims(payload.uid, { role: "user" });
    logger.info("User profile created", { uid: payload.uid });

    return profile;
  }

  async promoteToAdmin(uid: string): Promise<void> {
    await this.repo.setUserRole(uid, "admin");
    await auth.setCustomUserClaims(uid, { role: "admin" });
    logger.info("User promoted to admin", { uid });
  }

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    return this.repo.getUserById(uid);
  }

  /**
   * Role-based check helper.
   * Use in controllers after authMiddleware attaches req.user.
   */
  static hasRole(userRole: string, requiredRole: string): boolean {
    const hierarchy: Record<string, number> = { user: 1, moderator: 2, admin: 3 };
    return (hierarchy[userRole] ?? 0) >= (hierarchy[requiredRole] ?? 99);
  }
}

export const authService = new AuthService(
  // DI: inject repository
  new (require("./auth.repository").AuthRepository)()
);
