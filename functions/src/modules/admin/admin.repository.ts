import { db } from "../../infrastructure/firestore/firestore.client";
import { auth } from "../../config/firebase";
import { COLLECTIONS } from "../../shared/constants";
import { AdminUserView, PaginatedUsers } from "./admin.types";
import { UserProfile } from "../auth/auth.types";

export class AdminRepository {
  /**
   * List users via Firebase Auth (paginated by pageToken).
   * Avoids reading all Firestore users at once — uses Auth SDK pagination.
   */
  async listUsers(limit = 100, pageToken?: string): Promise<PaginatedUsers> {
    const result = await auth.listUsers(limit, pageToken);

    const users: AdminUserView[] = result.users.map((u) => ({
      uid: u.uid,
      email: u.email ?? "",
      displayName: u.displayName,
      role: (u.customClaims?.["role"] as string) ?? "user",
      createdAt: {
        toDate: () => new Date(u.metadata.creationTime),
      } as FirebaseFirestore.Timestamp,
      emailVerified: u.emailVerified,
      disabled: u.disabled,
    }));

    return { users, nextPageToken: result.pageToken };
  }

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const doc = await db.collection(COLLECTIONS.USERS).doc(uid).get();
    return doc.exists ? (doc.data() as UserProfile) : null;
  }

  async disableUser(uid: string): Promise<void> {
    await auth.updateUser(uid, { disabled: true });
  }

  async enableUser(uid: string): Promise<void> {
    await auth.updateUser(uid, { disabled: false });
  }

  async setUserRole(uid: string, role: string): Promise<void> {
    await auth.setCustomUserClaims(uid, { role });
    await db.collection(COLLECTIONS.USERS).doc(uid).update({ role });
  }

  async deleteUser(uid: string): Promise<void> {
    await auth.deleteUser(uid);
    // Soft-delete Firestore profile
    await db.collection(COLLECTIONS.USERS).doc(uid).update({ deleted: true, deletedAt: new Date() });
  }

  /**
   * Count documents in a collection — uses Firestore aggregation (avoids full scan).
   */
  async countCollection(collectionPath: string): Promise<number> {
    const snap = await db.collection(collectionPath).count().get();
    return snap.data().count;
  }
}

export const adminRepository = new AdminRepository();