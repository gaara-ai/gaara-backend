"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.habitService = exports.HabitService = void 0;
const firebase_1 = __importDefault(require("../../config/firebase"));
const logger_1 = require("../../shared/logger/logger");
const utils_1 = require("../../shared/utils");
class HabitService {
    constructor(repo) {
        this.repo = repo;
    }
    async createHabit(userId, payload) {
        logger_1.logger.info("Creating habit", { userId, title: payload.title });
        return this.repo.createHabit(userId, payload);
    }
    async listHabits(userId) {
        return this.repo.listHabits(userId);
    }
    async getHabit(userId, habitId) {
        const habit = await this.repo.getHabitById(userId, habitId);
        if (!habit)
            throw new utils_1.AppError(404, "Habit not found", "NOT_FOUND");
        if (habit.userId !== userId)
            throw new utils_1.AppError(403, "Forbidden", "FORBIDDEN");
        return habit;
    }
    async updateHabit(userId, habitId, updates) {
        await this.getHabit(userId, habitId); // ownership check
        await this.repo.updateHabit(userId, habitId, updates);
        return this.getHabit(userId, habitId);
    }
    async deleteHabit(userId, habitId) {
        await this.getHabit(userId, habitId); // ownership check
        await this.repo.deleteHabit(userId, habitId);
        logger_1.logger.info("Habit deactivated", { userId, habitId });
    }
    async logCompletion(userId, payload) {
        await this.getHabit(userId, payload.habitId); // ownership check
        const log = await this.repo.logCompletion(userId, payload.habitId, payload.note);
        logger_1.logger.info("Habit completion logged", { userId, habitId: payload.habitId });
        return log;
    }
    /**
     * Compute habit statistics including streak and completion rate.
     * Looks back 30 days to calculate stats.
     */
    async getStats(userId, habitId) {
        const habit = await this.getHabit(userId, habitId);
        const now = Date.now();
        const thirtyDaysAgo = firebase_1.default.firestore.Timestamp.fromMillis(now - 30 * 24 * 60 * 60 * 1000);
        const nowTs = firebase_1.default.firestore.Timestamp.fromMillis(now);
        const [logs, totalCompletions] = await Promise.all([
            this.repo.getLogsInRange(userId, habitId, thirtyDaysAgo, nowTs),
            this.repo.getTotalLogCount(userId, habitId),
        ]);
        // Build set of unique completion days (YYYY-MM-DD)
        const completedDays = new Set(logs.map((l) => l.completedAt.toDate().toISOString().split("T")[0]));
        // Calculate current streak (consecutive days backward from today)
        let currentStreak = 0;
        const today = new Date();
        for (let i = 0; i < 30; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split("T")[0];
            if (completedDays.has(key)) {
                currentStreak++;
            }
            else {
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
            }
            else {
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
exports.HabitService = HabitService;
exports.habitService = new HabitService(habit_repository_1.habitRepository);
const habit_repository_1 = require("./habit.repository");
//# sourceMappingURL=habit.service.js.map