import admin from "../../config/firebase";
import { logger } from "../../shared/logger/logger";
import { AppError } from "../../shared/utils";
import { HabitRepository } from "./habit.repository";
import {
  Habit,
  HabitLog,
  HabitStats,
  CreateHabitPayload,
  LogHabitPayload,
} from "./habit.types";

export class HabitService {
  constructor(private readonly repo: HabitRepository) {}

  async createHabit(userId: string, payload: CreateHabitPayload): Promise<Habit> {
    logger.info("Creating habit", { userId, title: payload.title });
    return this.repo.createHabit(userId, payload);
  }

  async listHabits(userId: string): Promise<Habit[]> {
    return this.repo.listHabits(userId);
  }

  async getHabit(userId: string, habitId: string): Promise<Habit> {
    const habit = await this.repo.getHabitById(userId, habitId);
    if (!habit) throw new AppError(404, "Habit not found", "NOT_FOUND");
    if (habit.userId !== userId) throw new AppError(403, "Forbidden", "FORBIDDEN");
    return habit;
  }

  async updateHabit(userId: string, habitId: string, updates: Partial<CreateHabitPayload>): Promise<Habit> {
    await this.getHabit(userId, habitId); // ownership check
    await this.repo.updateHabit(userId, habitId, updates);
    return this.getHabit(userId, habitId);
  }

  async deleteHabit(userId: string, habitId: string): Promise<void> {
    await this.getHabit(userId, habitId); // ownership check
    await this.repo.deleteHabit(userId, habitId);
    logger.info("Habit deactivated", { userId, habitId });
  }

  async logCompletion(userId: string, payload: LogHabitPayload): Promise<HabitLog> {
    await this.getHabit(userId, payload.habitId); // ownership check
    const log = await this.repo.logCompletion(userId, payload.habitId, payload.note);
    logger.info("Habit completion logged", { userId, habitId: payload.habitId });
    return log;
  }

  /**
   * Compute habit statistics including streak and completion rate.
   * Looks back 30 days to calculate stats.
   */
  async getStats(userId: string, habitId: string): Promise<HabitStats> {
    const habit = await this.getHabit(userId, habitId);

    const now = Date.now();
    const thirtyDaysAgo = admin.firestore.Timestamp.fromMillis(now - 30 * 24 * 60 * 60 * 1000);
    const nowTs = admin.firestore.Timestamp.fromMillis(now);

    const [logs, totalCompletions] = await Promise.all([
      this.repo.getLogsInRange(userId, habitId, thirtyDaysAgo, nowTs),
      this.repo.getTotalLogCount(userId, habitId),
    ]);

    // Build set of unique completion days (YYYY-MM-DD)
    const completedDays = new Set(
      logs.map((l) => l.completedAt.toDate().toISOString().split("T")[0])
    );

    // Calculate current streak (consecutive days backward from today)
    let currentStreak = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      if (completedDays.has(key)) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Longest streak within the 30-day window
    let longestStreak = 0;
    let runningStreak = 0;
    const sortedDays = Array.from(completedDays).sort();
    for (let i = 0; i < sortedDays.length; i++) {
      if (i === 0) {
        runningStreak = 1;
      } else {
        const prev = new Date(sortedDays[i - 1]);
        const curr = new Date(sortedDays[i]);
        const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
        runningStreak = diffDays === 1 ? runningStreak + 1 : 1;
      }
      longestStreak = Math.max(longestStreak, runningStreak);
    }

    const completionRate = Math.min(completedDays.size / 30, 1);

    return {
      habitId,
      currentStreak,
      longestStreak,
      totalCompletions,
      completionRate,
      lastCompletedAt: logs[0]?.completedAt,
    };
  }
}

export const habitService = new HabitService(habitRepository);

import { habitRepository } from "./habit.repository";