export interface Recommendation {
  id: string;
  userId: string;
  type: "article" | "exercise" | "meditation" | "habit" | "activity";
  title: string;
  description: string;
  rationale: string;
  score: number; // relevance 0-1
  tags: string[];
  createdAt: FirebaseFirestore.Timestamp;
  expiresAt: FirebaseFirestore.Timestamp;
}

export interface RecommendationContext {
  recentSentiments: string[];
  recentThemes: string[];
  userPreferences?: Record<string, unknown>;
}

export interface GenerateRecommendationsPayload {
  userId: string;
  context: RecommendationContext;
}
