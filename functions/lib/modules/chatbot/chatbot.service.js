"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatbotService = exports.ChatbotService = void 0;
const firebase_1 = __importDefault(require("../../config/firebase"));
const uuid_1 = require("uuid");
const logger_1 = require("../../shared/logger/logger");
const utils_1 = require("../../shared/utils");
const SYSTEM_PROMPT = `You are a compassionate wellness companion. You help users reflect on their emotions, 
build healthy habits, and maintain a positive mindset. 
- Keep responses concise (2-4 sentences unless asked for more).
- Be warm, non-judgmental, and encouraging.
- Never provide medical diagnoses or replace professional therapy.
- If the user seems distressed, gently suggest professional support.`;
const MAX_HISTORY_MESSAGES = 20; // Keep last 20 messages for context window
class ChatbotService {
    constructor(repo, llm) {
        this.repo = repo;
        this.llm = llm;
    }
    async sendMessage(userId, payload) {
        // Get or create session
        let session;
        if (payload.sessionId) {
            const existing = await this.repo.getSession(userId, payload.sessionId);
            if (!existing)
                throw new utils_1.AppError(404, "Chat session not found", "NOT_FOUND");
            if (existing.userId !== userId)
                throw new utils_1.AppError(403, "Forbidden", "FORBIDDEN");
            session = existing;
        }
        else {
            session = await this.repo.createSession(userId);
        }
        const now = firebase_1.default.firestore.Timestamp.now();
        // Build user message
        const userMessage = {
            id: (0, uuid_1.v4)(),
            role: "user",
            content: payload.message.slice(0, 2000), // cap input length
            createdAt: now,
        };
        // Build conversation history for LLM context (last N messages)
        const history = session.messages
            .slice(-MAX_HISTORY_MESSAGES)
            .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
            .join("\n");
        const contextualPrompt = history
            ? `Previous conversation:\n${history}\n\nUser: ${payload.message}`
            : payload.message;
        logger_1.logger.info("Chatbot sending message", { userId, sessionId: session.id });
        // Call LLM
        let replyContent;
        try {
            const response = await this.llm.complete({
                systemPrompt: SYSTEM_PROMPT,
                userMessage: contextualPrompt,
                userId,
            });
            replyContent = response.content;
        }
        catch (err) {
            logger_1.logger.warn("LLM failed in chatbot, using fallback", { userId, error: String(err) });
            replyContent =
                "I'm having trouble responding right now. Please try again in a moment.";
        }
        const assistantMessage = {
            id: (0, uuid_1.v4)(),
            role: "assistant",
            content: replyContent,
            createdAt: firebase_1.default.firestore.Timestamp.now(),
        };
        // Persist both messages
        await Promise.all([
            this.repo.appendMessage(userId, session.id, userMessage),
            this.repo.appendMessage(userId, session.id, assistantMessage),
        ]);
        return {
            sessionId: session.id,
            userMessage,
            assistantMessage,
        };
    }
    async getSession(userId, sessionId) {
        const session = await this.repo.getSession(userId, sessionId);
        if (!session)
            throw new utils_1.AppError(404, "Chat session not found", "NOT_FOUND");
        if (session.userId !== userId)
            throw new utils_1.AppError(403, "Forbidden", "FORBIDDEN");
        return session;
    }
    async listSessions(userId) {
        return this.repo.listSessions(userId);
    }
    async closeSession(userId, sessionId) {
        await this.getSession(userId, sessionId); // ownership check
        await this.repo.closeSession(userId, sessionId);
    }
}
exports.ChatbotService = ChatbotService;
exports.chatbotService = new ChatbotService(chatbot_repository_1.chatbotRepository, llm_client_1.llmClient);
const chatbot_repository_1 = require("./chatbot.repository");
const llm_client_1 = require("../../infrastructure/ai/llm.client");
//# sourceMappingURL=chatbot.service.js.map