export interface UserAnalytics {
  userId: string;
  period: "daily" | "weekly" | "monthly";
  periodKey: string; // e.g. "2024-01-15", "2024-W03", "2024-01"
  journalCount: number;
  averageSentimentScore: number;
  dominantEmotion: string;
  habitCompletionRate: number;
  streakDays: number;
  topThemes: string[];
  generatedAt: FirebaseFirestore.Timestamp;
}

export interface AggregateEvent {
  userId: string;
  eventType: "journal_created" | "habit_logged" | "session_completed" | "recommendation_viewed";
  metadata?: Record<string, unknown>;
  occurredAt: FirebaseFirestore.Timestamp;
}

export interface AnalyticsSummary {
  totalJournals: number;
  totalHabitLogs: number;
  averageSentiment: number;
  topThemes: string[];
  currentStreak: number;
  weeklyActivity: WeeklyActivity[];
}

export interface WeeklyActivity {
  week: string;
  journalCount: number;
  habitCount: number;
  avgSentiment: number;
}