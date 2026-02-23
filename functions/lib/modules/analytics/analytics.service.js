"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsService = exports.AnalyticsService = void 0;
const firebase_1 = __importDefault(require("../../config/firebase"));
const logger_1 = require("../../shared/logger/logger");
class AnalyticsService {
    constructor(repo) {
        this.repo = repo;
    }
    /**
     * Track a single user event (fire-and-forget safe).
     */
    async trackEvent(event) {
        try {
            await this.repo.recordEvent(event);
        }
        catch (err) {
            // Non-fatal: analytics errors should never break main flows
            logger_1.logger.warn("Failed to track event", { eventType: event.eventType, error: String(err) });
        }
    }
    /**
     * Get current week key in format YYYY-Www
     */
    getWeekKey(date = new Date()) {
        const year = date.getFullYear();
        const start = new Date(year, 0, 1);
        const week = Math.ceil(((date.getTime() - start.getTime()) / 86400000 + start.getDay() + 1) / 7);
        return `${year}-W${String(week).padStart(2, "0")}`;
    }
    /**
     * Build an analytics summary from events in the last N days.
     * Called by the scheduled aggregation job or on-demand.
     */
    async buildWeeklySummary(userId) {
        const now = Date.now();
        const sevenDaysAgo = firebase_1.default.firestore.Timestamp.fromMillis(now - 7 * 24 * 60 * 60 * 1000);
        const nowTs = firebase_1.default.firestore.Timestamp.fromMillis(now);
        const events = await this.repo.getEvents(userId, sevenDaysAgo, nowTs);
        const journalEvents = events.filter((e) => e.eventType === "journal_created");
        const habitEvents = events.filter((e) => e.eventType === "habit_logged");
        // Aggregate sentiment scores from journal events
        const sentimentScores = journalEvents
            .map((e) => e.metadata?.sentimentScore ?? null)
            .filter((s) => s !== null);
        const avgSentiment = sentimentScores.length > 0
            ? sentimentScores.reduce((a, b) => a + b, 0) / sentimentScores.length
            : 0.5;
        // Top themes from journal events
        const themeCounts = {};
        journalEvents.forEach((e) => {
            const themes = e.metadata?.themes ?? [];
            themes.forEach((t) => {
                themeCounts[t] = (themeCounts[t] ?? 0) + 1;
            });
        });
        const topThemes = Object.entries(themeCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([theme]) => theme);
        // Dominant emotion
        const emotionCounts = {};
        journalEvents.forEach((e) => {
            const emotions = e.metadata?.emotions ?? [];
            emotions.forEach((em) => {
                emotionCounts[em] = (emotionCounts[em] ?? 0) + 1;
            });
        });
        const dominantEmotion = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "neutral";
        const summary = {
            userId,
            period: "weekly",
            periodKey: this.getWeekKey(),
            journalCount: journalEvents.length,
            averageSentimentScore: Number(avgSentiment.toFixed(3)),
            dominantEmotion,
            habitCompletionRate: habitEvents.length > 0 ? Math.min(habitEvents.length / 7, 1) : 0,
            streakDays: this.calculateStreak(habitEvents),
            topThemes,
            generatedAt: firebase_1.default.firestore.Timestamp.now(),
        };
        await this.repo.saveSummary(summary);
        logger_1.logger.info("Weekly analytics summary built", { userId, period: summary.periodKey });
        return summary;
    }
    calculateStreak(habitEvents) {
        const days = new Set(habitEvents.map((e) => e.occurredAt.toDate().toISOString().split("T")[0]));
        let streak = 0;
        const today = new Date();
        for (let i = 0; i < 30; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            if (days.has(d.toISOString().split("T")[0])) {
                streak++;
            }
            else {
                break;
            }
        }
        return streak;
    }
    /**
     * Get a dashboard-ready summary for the current user.
     */
    async getDashboardSummary(userId) {
        const recentSummaries = await this.repo.getRecentSummaries(userId, 8);
        const weeklyActivity = recentSummaries.map((s) => ({
            week: s.periodKey,
            journalCount: s.journalCount,
            habitCount: Math.round(s.habitCompletionRate * 7),
            avgSentiment: s.averageSentimentScore,
        }));
        const latest = recentSummaries[0];
        return {
            totalJournals: recentSummaries.reduce((a, b) => a + b.journalCount, 0),
            totalHabitLogs: recentSummaries.reduce((a, b) => a + Math.round(b.habitCompletionRate * 7), 0),
            averageSentiment: latest?.averageSentimentScore ?? 0.5,
            topThemes: latest?.topThemes ?? [],
            currentStreak: latest?.streakDays ?? 0,
            weeklyActivity,
        };
    }
}
exports.AnalyticsService = AnalyticsService;
exports.analyticsService = new AnalyticsService(analytics_repository_1.analyticsRepository);
const analytics_repository_1 = require("./analytics.repository");
//# sourceMappingURL=analytics.service.js.map