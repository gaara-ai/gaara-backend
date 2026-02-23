import admin from "../../config/firebase";
import { logger } from "../../shared/logger/logger";
import { LLMClient } from "../../infrastructure/ai/llm.client";
import { SentimentClient } from "../../infrastructure/ai/sentiment.client";
import { JournalRepository } from "./journal.repository";
import {
  JournalEntry,
  JournalListResult,
  AnalyzeJournalResult,
  JournalAnalysis,
  JournalSentiment,
} from "./journal.types";
import { CreateJournalInput, ListJournalInput } from "./journal.validator";
import { AppError } from "../../shared/utils";

const ANALYSIS_SYSTEM_PROMPT = `You are a compassionate journal analyst. Given a journal entry, respond ONLY with valid JSON:
{
  "summary": "1-2 sentence summary",
  "themes": ["theme1", "theme2"],
  "insights": ["insight1", "insight2"]
}
No explanation, no markdown. JSON only.`;

export class JournalService {
  constructor(
    private readonly repo: JournalRepository,
    private readonly llm: LLMClient,
    private readonly sentiment: SentimentClient
  ) {}

  /**
   * Main analyze flow:
   * 1. Create journal entry in Firestore
   * 2. Run sentiment analysis (fast)
   * 3. Run LLM analysis with fallback
   * 4. Store results
   */
  async analyzeEntry(userId: string, input: CreateJournalInput): Promise<AnalyzeJournalResult> {
    const timer = logger.time("journal.analyzeEntry");

    // Step 1: Persist draft entry
    logger.info("Creating journal entry", { userId });
    const entry = await this.repo.createEntry(userId, input);

    // Step 2: Sentiment analysis — fail fast, non-blocking for main flow
    let sentimentResult: JournalSentiment;
    try {
      const raw = await this.sentiment.analyze(input.text);
      sentimentResult = {
        label: raw.label,
        score: raw.score,
        emotions: raw.emotions,
      };
    } catch (err) {
      logger.warn("Sentiment analysis failed, using fallback", { userId, error: String(err) });
      sentimentResult = { label: "neutral", score: 0.5, emotions: [] };
    }

    // Step 3: LLM analysis with fallback
    let analysisResult: JournalAnalysis;
    try {
      const llmResponse = await this.llm.complete({
        systemPrompt: ANALYSIS_SYSTEM_PROMPT,
        userMessage: input.text,
        userId,
      });

      const parsed = JSON.parse(llmResponse.content) as {
        summary: string;
        themes: string[];
        insights: string[];
      };

      analysisResult = {
        summary: parsed.summary ?? "Analysis unavailable",
        themes: parsed.themes ?? [],
        insights: parsed.insights ?? [],
        generatedAt: admin.firestore.Timestamp.now(),
        model: llmResponse.model,
      };
    } catch (err) {
      logger.warn("LLM analysis failed, using fallback", { userId, error: String(err) });
      analysisResult = {
        summary: "Analysis temporarily unavailable",
        themes: [],
        insights: [],
        generatedAt: admin.firestore.Timestamp.now(),
        model: "fallback",
      };
    }

    // Step 4: Persist analysis results
    await this.repo.updateAnalysis(userId, entry.id, sentimentResult, analysisResult);
    timer.end();

    logger.info("Journal analysis complete", { userId, entryId: entry.id });

    return {
      entry: { ...entry, sentiment: sentimentResult, analysis: analysisResult },
      sentiment: sentimentResult,
      analysis: analysisResult,
    };
  }

  async listEntries(userId: string, input: ListJournalInput): Promise<JournalListResult> {
    return this.repo.listEntries(userId, input.limit as 20, input.cursor, input.tag);
  }

  async getEntry(userId: string, entryId: string): Promise<JournalEntry> {
    const entry = await this.repo.getEntryById(userId, entryId);
    if (!entry) throw new AppError(404, "Journal entry not found", "NOT_FOUND");
    if (entry.userId !== userId) throw new AppError(403, "Forbidden", "FORBIDDEN");
    return entry;
  }
}

// Factory (DI) — wires dependencies
import { journalRepository } from "./journal.repository";
import { llmClient } from "../../infrastructure/ai/llm.client";
import { sentimentClient } from "../../infrastructure/ai/sentiment.client";

export const journalService = new JournalService(journalRepository, llmClient, sentimentClient);
