"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationEngine = exports.RecommendationEngine = void 0;
const logger_1 = require("../../shared/logger/logger");
const uuid_1 = require("uuid");
const firebase_1 = __importDefault(require("../../config/firebase"));
const SYSTEM_PROMPT = `You are a wellness recommendation engine. Given user context, respond ONLY with a JSON array of recommendations:
[{"type":"meditation","title":"...","description":"...","rationale":"...","score":0.9,"tags":["stress"]}]
Generate 3-5 diverse, actionable recommendations. JSON only.`;
class RecommendationEngine {
    constructor(llm) {
        this.llm = llm;
    }
    async generate(userId, context) {
        logger_1.logger.info("Generating recommendations", { userId });
        const contextText = JSON.stringify({
            recentEmotions: context.recentSentiments,
            themes: context.recentThemes,
        });
        const response = await this.llm.complete({
            systemPrompt: SYSTEM_PROMPT,
            userMessage: contextText,
            userId,
        });
        let parsed = [];
        try {
            parsed = JSON.parse(response.content);
        }
        catch {
            logger_1.logger.warn("Failed to parse LLM recommendations", { userId });
            return [];
        }
        const now = firebase_1.default.firestore.Timestamp.now();
        const expiresAt = firebase_1.default.firestore.Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);
        return parsed.map((r) => ({
            ...r,
            id: (0, uuid_1.v4)(),
            userId,
            createdAt: now,
            expiresAt,
        }));
    }
}
exports.RecommendationEngine = RecommendationEngine;
const llm_client_1 = require("../../infrastructure/ai/llm.client");
exports.recommendationEngine = new RecommendationEngine(llm_client_1.llmClient);
//# sourceMappingURL=recommendation.engine.js.map