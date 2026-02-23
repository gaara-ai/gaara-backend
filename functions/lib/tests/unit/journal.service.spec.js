"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const journal_service_1 = require("../../modules/journal/journal.service");
const journal_repository_1 = require("../../modules/journal/journal.repository");
const llm_client_1 = require("../../infrastructure/ai/llm.client");
const sentiment_client_1 = require("../../infrastructure/ai/sentiment.client");
// Mock all dependencies
jest.mock("../../modules/journal/journal.repository");
jest.mock("../../infrastructure/ai/llm.client");
jest.mock("../../infrastructure/ai/sentiment.client");
jest.mock("../../config/firebase", () => ({
    db: {},
    auth: {},
    default: {
        firestore: { Timestamp: { now: () => ({ toDate: () => new Date() }) } },
    },
}));
const mockEntry = {
    id: "entry-1",
    userId: "user-1",
    text: "I had a great day today.",
    createdAt: {},
    updatedAt: {},
};
const mockSentiment = { label: "positive", score: 0.9, emotions: ["happy"], cached: false };
const mockLLMResponse = {
    content: JSON.stringify({
        summary: "A positive day",
        themes: ["happiness"],
        insights: ["User is feeling well"],
    }),
    model: "gpt-4o-mini",
    cached: false,
    latencyMs: 200,
};
describe("JournalService", () => {
    let service;
    let repoMock;
    let llmMock;
    let sentimentMock;
    beforeEach(() => {
        repoMock = new journal_repository_1.JournalRepository();
        llmMock = new llm_client_1.LLMClient();
        sentimentMock = new sentiment_client_1.SentimentClient();
        repoMock.createEntry = jest.fn().mockResolvedValue(mockEntry);
        repoMock.updateAnalysis = jest.fn().mockResolvedValue(undefined);
        llmMock.complete = jest.fn().mockResolvedValue(mockLLMResponse);
        sentimentMock.analyze = jest.fn().mockResolvedValue(mockSentiment);
        service = new journal_service_1.JournalService(repoMock, llmMock, sentimentMock);
    });
    test("analyzeEntry returns entry with sentiment and analysis", async () => {
        const result = await service.analyzeEntry("user-1", {
            text: "I had a great day today.",
        });
        expect(result.sentiment.label).toBe("positive");
        expect(result.analysis.summary).toBe("A positive day");
        expect(repoMock.createEntry).toHaveBeenCalledWith("user-1", { text: "I had a great day today." });
        expect(repoMock.updateAnalysis).toHaveBeenCalledTimes(1);
    });
    test("analyzeEntry falls back gracefully when LLM fails", async () => {
        llmMock.complete = jest.fn().mockRejectedValue(new Error("LLM timeout"));
        const result = await service.analyzeEntry("user-1", {
            text: "I had a great day today.",
        });
        // Should not throw — should use fallback
        expect(result.analysis.summary).toBe("Analysis temporarily unavailable");
        expect(result.analysis.model).toBe("fallback");
    });
});
//# sourceMappingURL=journal.service.spec.js.map