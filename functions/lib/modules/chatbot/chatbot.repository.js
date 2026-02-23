"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatbotRepository = exports.ChatbotRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const firebase_1 = __importDefault(require("../../config/firebase"));
const uuid_1 = require("uuid");
const CHAT_COLLECTION = "chatSessions";
class ChatbotRepository {
    col(userId) {
        return firestore_client_1.db.collection(CHAT_COLLECTION).doc(userId).collection("sessions");
    }
    async createSession(userId) {
        const id = (0, uuid_1.v4)();
        const now = firebase_1.default.firestore.Timestamp.now();
        const session = {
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
    async getSession(userId, sessionId) {
        const doc = await this.col(userId).doc(sessionId).get();
        return doc.exists ? doc.data() : null;
    }
    /**
     * Append a message to the session's messages array and update timestamp.
     * Uses arrayUnion to avoid overwriting concurrent writes.
     */
    async appendMessage(userId, sessionId, message) {
        await this.col(userId).doc(sessionId).update({
            messages: firebase_1.default.firestore.FieldValue.arrayUnion(message),
            updatedAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
    async listSessions(userId, limit = 20) {
        const snap = await this.col(userId)
            .where("isActive", "==", true)
            .orderBy("updatedAt", "desc")
            .limit(limit)
            .get();
        return snap.docs.map((d) => d.data());
    }
    async closeSession(userId, sessionId) {
        await this.col(userId).doc(sessionId).update({
            isActive: false,
            updatedAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
}
exports.ChatbotRepository = ChatbotRepository;
exports.chatbotRepository = new ChatbotRepository();
//# sourceMappingURL=chatbot.repository.js.map