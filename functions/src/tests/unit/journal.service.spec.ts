import { JournalService } from "../../modules/journal/journal.service";
import { JournalRepository } from "../../modules/journal/journal.repository";
import { LLMClient } from "../../infrastructure/ai/llm.client";
import { SentimentClient } from "../../infrastructure/ai/sentiment.client";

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
  createdAt: {} as FirebaseFirestore.Timestamp,
  updatedAt: {} as FirebaseFirestore.Timestamp,
};

const mockSentiment = { label: "positive" as const, score: 0.9, emotions: ["happy"], cached: false };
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
  let service: JournalService;
  let repoMock: jest.Mocked<JournalRepository>;
  let llmMock: jest.Mocked<LLMClient>;
  let sentimentMock: jest.Mocked<SentimentClient>;

  beforeEach(() => {
    repoMock = new JournalRepository() as jest.Mocked<JournalRepository>;
    llmMock = new LLMClient() as jest.Mocked<LLMClient>;
    sentimentMock = new SentimentClient() as jest.Mocked<SentimentClient>;

    repoMock.createEntry = jest.fn().mockResolvedValue(mockEntry);
    repoMock.updateAnalysis = jest.fn().mockResolvedValue(undefined);
    llmMock.complete = jest.fn().mockResolvedValue(mockLLMResponse);
    sentimentMock.analyze = jest.fn().mockResolvedValue(mockSentiment);

    service = new JournalService(repoMock, llmMock, sentimentMock);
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
