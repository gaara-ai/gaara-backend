export interface JournalEntry {
  id: string;
  userId: string;
  text: string;
  title?: string;
  tags?: string[];
  sentiment?: JournalSentiment;
  analysis?: JournalAnalysis;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export interface JournalSentiment {
  label: "positive" | "negative" | "neutral" | "mixed";
  score: number;
  emotions: string[];
}

export interface JournalAnalysis {
  summary: string;
  themes: string[];
  insights: string[];
  generatedAt: FirebaseFirestore.Timestamp;
  model: string;
}

export interface CreateJournalPayload {
  text: string;
  title?: string;
  tags?: string[];
}

export interface JournalListResult {
  entries: JournalEntry[];
  nextCursor?: string;
  total?: number;
}

export interface AnalyzeJournalResult {
  entry: JournalEntry;
  sentiment: JournalSentiment;
  analysis: JournalAnalysis;
}
