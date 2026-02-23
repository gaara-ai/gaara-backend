import { RecommendationEngine } from "./recommendation.engine";
import { RecommendationRepository } from "./recommendation.repository";
import { GenerateRecommendationsPayload, Recommendation } from "./recommendation.types";
import { logger } from "../../shared/logger/logger";

export class RecommendationService {
  constructor(
    private readonly engine: RecommendationEngine,
    private readonly repo: RecommendationRepository
  ) {}

  async generateAndSave(payload: GenerateRecommendationsPayload): Promise<Recommendation[]> {
    logger.info("Generating recommendations for user", { userId: payload.userId });
    const recs = await this.engine.generate(payload.userId, payload.context);
    if (recs.length > 0) {
      await this.repo.saveRecommendations(payload.userId, recs);
    }
    return recs;
  }

  async getActiveRecommendations(userId: string): Promise<Recommendation[]> {
    return this.repo.listActive(userId);
  }
}

import { recommendationEngine } from "./recommendation.engine";
import { recommendationRepository } from "./recommendation.repository";

export const recommendationService = new RecommendationService(
  recommendationEngine,
  recommendationRepository
);
