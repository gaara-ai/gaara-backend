import admin from "../../config/firebase";
import { v4 as uuidv4 } from "uuid";
import { logger } from "../../shared/logger/logger";
import { AppError } from "../../shared/utils";
import { LLMClient } from "../../infrastructure/ai/llm.client";
import { ChatbotRepository } from "./chatbot.repository";
import { ChatSession, ChatMessage, SendMessagePayload, SendMessageResult } from "./chatbot.types";

const SYSTEM_PROMPT = `You are a compassionate wellness companion. You help users reflect on their emotions, 
build healthy habits, and maintain a positive mindset. 
- Keep responses concise (2-4 sentences unless asked for more).
- Be warm, non-judgmental, and encouraging.
- Never provide medical diagnoses or replace professional therapy.
- If the user seems distressed, gently suggest professional support.`;

const MAX_HISTORY_MESSAGES = 20; // Keep last 20 messages for context window

export class ChatbotService {
  constructor(
    private readonly repo: ChatbotRepository,
    private readonly llm: LLMClient
  ) {}

  async sendMessage(userId: string, payload: SendMessagePayload): Promise<SendMessageResult> {
    // Get or create session
    let session: ChatSession;
    if (payload.sessionId) {
      const existing = await this.repo.getSession(userId, payload.sessionId);
      if (!existing) throw new AppError(404, "Chat session not found", "NOT_FOUND");
      if (existing.userId !== userId) throw new AppError(403, "Forbidden", "FORBIDDEN");
      session = existing;
    } else {
      session = await this.repo.createSession(userId);
    }

    const now = admin.firestore.Timestamp.now();

    // Build user message
    const userMessage: ChatMessage = {
      id: uuidv4(),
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

    logger.info("Chatbot sending message", { userId, sessionId: session.id });

    // Call LLM
    let replyContent: string;
    try {
      const response = await this.llm.complete({
        systemPrompt: SYSTEM_PROMPT,
        userMessage: contextualPrompt,
        userId,
      });
      replyContent = response.content;
    } catch (err) {
      logger.warn("LLM failed in chatbot, using fallback", { userId, error: String(err) });
      replyContent =
        "I'm having trouble responding right now. Please try again in a moment.";
    }

    const assistantMessage: ChatMessage = {
      id: uuidv4(),
      role: "assistant",
      content: replyContent,
      createdAt: admin.firestore.Timestamp.now(),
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

  async getSession(userId: string, sessionId: string): Promise<ChatSession> {
    const session = await this.repo.getSession(userId, sessionId);
    if (!session) throw new AppError(404, "Chat session not found", "NOT_FOUND");
    if (session.userId !== userId) throw new AppError(403, "Forbidden", "FORBIDDEN");
    return session;
  }

  async listSessions(userId: string): Promise<ChatSession[]> {
    return this.repo.listSessions(userId);
  }

  async closeSession(userId: string, sessionId: string): Promise<void> {
    await this.getSession(userId, sessionId); // ownership check
    await this.repo.closeSession(userId, sessionId);
  }
}

export const chatbotService = new ChatbotService(chatbotRepository, llmClient);

import { chatbotRepository } from "./chatbot.repository";
import { llmClient } from "../../infrastructure/ai/llm.client";