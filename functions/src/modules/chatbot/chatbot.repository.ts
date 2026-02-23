import { db } from "../../infrastructure/firestore/firestore.client";
import { COLLECTIONS } from "../../shared/constants";
import { ChatSession, ChatMessage } from "./chatbot.types";
import admin from "../../config/firebase";
import { v4 as uuidv4 } from "uuid";

const CHAT_COLLECTION = "chatSessions";

export class ChatbotRepository {
  private col(userId: string) {
    return db.collection(CHAT_COLLECTION).doc(userId).collection("sessions");
  }

  async createSession(userId: string): Promise<ChatSession> {
    const id = uuidv4();
    const now = admin.firestore.Timestamp.now();
    const session: ChatSession = {
      id,
      userId,
      messages: [],
      createdAt: now,
      updatedAt: now,
      isActive: true,
    };
    await this.col(userId).doc(id).set(session);
    return session;
  }

  async getSession(userId: string, sessionId: string): Promise<ChatSession | null> {
    const doc = await this.col(userId).doc(sessionId).get();
    return doc.exists ? (doc.data() as ChatSession) : null;
  }

  /**
   * Append a message to the session's messages array and update timestamp.
   * Uses arrayUnion to avoid overwriting concurrent writes.
   */
  async appendMessage(userId: string, sessionId: string, message: ChatMessage): Promise<void> {
    await this.col(userId).doc(sessionId).update({
      messages: admin.firestore.FieldValue.arrayUnion(message),
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async listSessions(userId: string, limit = 20): Promise<ChatSession[]> {
    const snap = await this.col(userId)
      .where("isActive", "==", true)
      .orderBy("updatedAt", "desc")
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as ChatSession);
  }

  async closeSession(userId: string, sessionId: string): Promise<void> {
    await this.col(userId).doc(sessionId).update({
      isActive: false,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }
}

export const chatbotRepository = new ChatbotRepository();