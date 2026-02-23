"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.journalService = exports.JournalService = void 0;
const firebase_1 = __importDefault(require("../../config/firebase"));
const logger_1 = require("../../shared/logger/logger");
const utils_1 = require("../../shared/utils");
const ANALYSIS_SYSTEM_PROMPT = `You are a compassionate journal analyst. Given a journal entry, respond ONLY with valid JSON:
{
  "summary": "1-2 sentence summary",
  "themes": ["theme1", "theme2"],
  "insights": ["insight1", "insight2"]
}
No explanation, no markdown. JSON only.`;
class JournalService {
    constructor(repo, llm, sentiment) {
        this.repo = repo;
        this.llm = llm;
        this.sentiment = sentiment;
    }
    /**
     * Main analyze flow:
     * 1. Create journal entry in Firestore
     * 2. Run sentiment analysis (fast)
     * 3. Run LLM analysis with fallback
     * 4. Store results
     */
    async analyzeEntry(userId, input) {
        const timer = logger_1.logger.time("journal.analyzeEntry");
        // Step 1: Persist draft entry
        logger_1.logger.info("Creating journal entry", { userId });
        const entry = await this.repo.createEntry(userId, input);
        // Step 2: Sentiment analysis — fail fast, non-blocking for main flow
        let sentimentResult;
        try {
            const raw = await this.sentiment.analyze(input.text);
            sentimentResult = {
                label: raw.label,
                score: raw.score,
                emotions: raw.emotions,
            };
        }
        catch (err) {
            logger_1.logger.warn("Sentiment analysis failed, using fallback", { userId, error: String(err) });
            sentimentResult = { label: "neutral", score: 0.5, emotions: [] };
        }
        // Step 3: LLM analysis with fallback
        let analysisResult;
        try {
            const llmResponse = await this.llm.complete({
                systemPrompt: ANALYSIS_SYSTEM_PROMPT,
                userMessage: input.text,
                userId,
            });
            const parsed = JSON.parse(llmResponse.content);
            analysisResult = {
                summary: parsed.summary ?? "Analysis unavailable",
                themes: parsed.themes ?? [],
                insights: parsed.insights ?? [],
                generatedAt: firebase_1.default.firestore.Timestamp.now(),
                model: llmResponse.model,
            };
        }
        catch (err) {
            logger_1.logger.warn("LLM analysis failed, using fallback", { userId, error: String(err) });
            analysisResult = {
                summary: "Analysis temporarily unavailable",
                themes: [],
                insights: [],
                generatedAt: firebase_1.default.firestore.Timestamp.now(),
                model: "fallback",
            };
        }
        // Step 4: Persist analysis results
        await this.repo.updateAnalysis(userId, entry.id, sentimentResult, analysisResult);
        timer.end();
        logger_1.logger.info("Journal analysis complete", { userId, entryId: entry.id });
        return {
            entry: { ...entry, sentiment: sentimentResult, analysis: analysisResult },
            sentiment: sentimentResult,
            analysis: analysisResult,
        };
    }
    async listEntries(userId, input) {
        return this.repo.listEntries(userId, input.limit, input.cursor, input.tag);
    }
    async getEntry(userId, entryId) {
        const entry = await this.repo.getEntryById(userId, entryId);
        if (!entry)
            throw new utils_1.AppError(404, "Journal entry not found", "NOT_FOUND");
        if (entry.userId !== userId)
            throw new utils_1.AppError(403, "Forbidden", "FORBIDDEN");
        return entry;
    }
}
exports.JournalService = JournalService;
// Factory (DI) — wires dependencies
const journal_repository_1 = require("./journal.repository");
const llm_client_1 = require("../../infrastructure/ai/llm.client");
const sentiment_client_1 = require("../../infrastructure/ai/sentiment.client");
exports.journalService = new JournalService(journal_repository_1.journalRepository, llm_client_1.llmClient, sentiment_client_1.sentimentClient);
//# sourceMappingURL=journal.service.js.map