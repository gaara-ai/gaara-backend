"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationService = exports.RecommendationService = void 0;
const logger_1 = require("../../shared/logger/logger");
class RecommendationService {
    constructor(engine, repo) {
        this.engine = engine;
        this.repo = repo;
    }
    async generateAndSave(payload) {
        logger_1.logger.info("Generating recommendations for user", { userId: payload.userId });
        const recs = await this.engine.generate(payload.userId, payload.context);
        if (recs.length > 0) {
            await this.repo.saveRecommendations(payload.userId, recs);
        }
        return recs;
    }
    async getActiveRecommendations(userId) {
        return this.repo.listActive(userId);
    }
}
exports.RecommendationService = RecommendationService;
const recommendation_engine_1 = require("./recommendation.engine");
const recommendation_repository_1 = require("./recommendation.repository");
exports.recommendationService = new RecommendationService(recommendation_engine_1.recommendationEngine, recommendation_repository_1.recommendationRepository);
//# sourceMappingURL=recommendation.service.js.map