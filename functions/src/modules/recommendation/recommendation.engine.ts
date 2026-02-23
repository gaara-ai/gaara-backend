import { LLMClient } from "../../infrastructure/ai/llm.client";
import { RecommendationContext, Recommendation } from "./recommendation.types";
import { logger } from "../../shared/logger/logger";
import { v4 as uuidv4 } from "uuid";
import admin from "../../config/firebase";

const SYSTEM_PROMPT = `You are a wellness recommendation engine. Given user context, respond ONLY with a JSON array of recommendations:
[{"type":"meditation","title":"...","description":"...","rationale":"...","score":0.9,"tags":["stress"]}]
Generate 3-5 diverse, actionable recommendations. JSON only.`;

export class RecommendationEngine {
  constructor(private readonly llm: LLMClient) {}

  async generate(userId: string, context: RecommendationContext): Promise<Recommendation[]> {
    logger.info("Generating recommendations", { userId });

    const contextText = JSON.stringify({
      recentEmotions: context.recentSentiments,
      themes: context.recentThemes,
    });

    const response = await this.llm.complete({
      systemPrompt: SYSTEM_PROMPT,
      userMessage: contextText,
      userId,
    });

    let parsed: Array<Omit<Recommendation, "id" | "userId" | "createdAt" | "expiresAt">> = [];
    try {
      parsed = JSON.parse(response.content);
    } catch {
      logger.warn("Failed to parse LLM recommendations", { userId });
      return [];
    }

    const now = admin.firestore.Timestamp.now();
    const expiresAt = admin.firestore.Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);

    return parsed.map((r) => ({
      ...r,
      id: uuidv4(),
      userId,
      createdAt: now,
      expiresAt,
    }));
  }
}

import { llmClient } from "../../infrastructure/ai/llm.client";
export const recommendationEngine = new RecommendationEngine(llmClient);
