// TODO: Implement habit types
// Placeholder — follow the same DI pattern as journal module
export interface Habit {
  id: string;
  userId: string;
  title: string;
  description?: string;
  frequency: "daily" | "weekly" | "monthly";
  targetCount: number;
  color?: string;
  icon?: string;
  isActive: boolean;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export interface HabitLog {
  id: string;
  habitId: string;
  userId: string;
  completedAt: FirebaseFirestore.Timestamp;
  note?: string;
}

export interface HabitStats {
  habitId: string;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  completionRate: number;
  lastCompletedAt?: FirebaseFirestore.Timestamp;
}

export interface CreateHabitPayload {
  title: string;
  description?: string;
  frequency: "daily" | "weekly" | "monthly";
  targetCount: number;
  color?: string;
  icon?: string;
}

export interface LogHabitPayload {
  habitId: string;
  note?: string;
}
