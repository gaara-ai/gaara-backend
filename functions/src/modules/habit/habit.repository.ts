import { db, executeBatch } from "../../infrastructure/firestore/firestore.client";
import { COLLECTIONS } from "../../shared/constants";
import { Habit, HabitLog, HabitStats, CreateHabitPayload } from "./habit.types";
import admin from "../../config/firebase";
import { v4 as uuidv4 } from "uuid";

export class HabitRepository {
  private habitsCol(userId: string) {
    return db.collection(COLLECTIONS.HABITS).doc(userId).collection("items");
  }

  private logsCol(userId: string, habitId: string) {
    return db
      .collection(COLLECTIONS.HABITS)
      .doc(userId)
      .collection("items")
      .doc(habitId)
      .collection("logs");
  }

  async createHabit(userId: string, payload: CreateHabitPayload): Promise<Habit> {
    const id = uuidv4();
    const now = admin.firestore.Timestamp.now();
    const habit: Habit = {
      id,
      userId,
      ...payload,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    await this.habitsCol(userId).doc(id).set(habit);
    return habit;
  }

  async getHabitById(userId: string, habitId: string): Promise<Habit | null> {
    const doc = await this.habitsCol(userId).doc(habitId).get();
    return doc.exists ? (doc.data() as Habit) : null;
  }

  async listHabits(userId: string, activeOnly = true): Promise<Habit[]> {
    let query = this.habitsCol(userId).orderBy("createdAt", "desc") as FirebaseFirestore.Query;
    if (activeOnly) query = query.where("isActive", "==", true);
    const snap = await query.get();
    return snap.docs.map((d) => d.data() as Habit);
  }

  async updateHabit(userId: string, habitId: string, updates: Partial<Habit>): Promise<void> {
    await this.habitsCol(userId).doc(habitId).update({
      ...updates,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async deleteHabit(userId: string, habitId: string): Promise<void> {
    await this.habitsCol(userId).doc(habitId).update({
      isActive: false,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async logCompletion(userId: string, habitId: string, note?: string): Promise<HabitLog> {
    const id = uuidv4();
    const now = admin.firestore.Timestamp.now();
    const log: HabitLog = { id, habitId, userId, completedAt: now, note };
    await this.logsCol(userId, habitId).doc(id).set(log);
    return log;
  }

  /**
   * Fetch logs within a date range — used for streak and stats calculation.
   * Avoids N+1 by fetching all logs in one query.
   */
  async getLogsInRange(
    userId: string,
    habitId: string,
    from: FirebaseFirestore.Timestamp,
    to: FirebaseFirestore.Timestamp
  ): Promise<HabitLog[]> {
    const snap = await this.logsCol(userId, habitId)
      .where("completedAt", ">=", from)
      .where("completedAt", "<=", to)
      .orderBy("completedAt", "desc")
      .get();
    return snap.docs.map((d) => d.data() as HabitLog);
  }

  async getTotalLogCount(userId: string, habitId: string): Promise<number> {
    const snap = await this.logsCol(userId, habitId).count().get();
    return snap.data().count;
  }
}

export const habitRepository = new HabitRepository();