import { db } from "../../infrastructure/firestore/firestore.client";
import { COLLECTIONS } from "../../shared/constants";
import { UserProfile, CreateUserPayload } from "./auth.types";
import admin from "../../config/firebase";

export class AuthRepository {
  private get col() {
    return db.collection(COLLECTIONS.USERS);
  }

  async createUser(payload: CreateUserPayload): Promise<UserProfile> {
    const now = admin.firestore.Timestamp.now();
    const profile: UserProfile = {
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName,
      role: "user",
      createdAt: now,
      updatedAt: now,
      emailVerified: false,
    };

    await this.col.doc(payload.uid).set(profile);
    return profile;
  }

  async getUserById(uid: string): Promise<UserProfile | null> {
    const doc = await this.col.doc(uid).get();
    return doc.exists ? (doc.data() as UserProfile) : null;
  }

  async updateUser(uid: string, updates: Partial<UserProfile>): Promise<void> {
    await this.col.doc(uid).update({
      ...updates,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async setUserRole(uid: string, role: UserProfile["role"]): Promise<void> {
    await this.col.doc(uid).update({ role, updatedAt: admin.firestore.Timestamp.now() });
  }
}

export const authRepository = new AuthRepository();
