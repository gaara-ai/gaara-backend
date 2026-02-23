"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.journalRepository = exports.JournalRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const constants_1 = require("../../shared/constants");
const firebase_1 = __importDefault(require("../../config/firebase"));
const uuid_1 = require("uuid");
class JournalRepository {
    col(userId) {
        // User-scoped subcollection — avoids N+1 cross-user reads
        // Pattern: /journals/{userId}/entries/{entryId}
        return firestore_client_1.db.collection(constants_1.COLLECTIONS.JOURNALS).doc(userId).collection("entries");
    }
    async createEntry(userId, data) {
        const id = (0, uuid_1.v4)();
        const now = firebase_1.default.firestore.Timestamp.now();
        const entry = {
            id,
            userId,
            text: data.text,
            title: data.title,
            tags: data.tags,
            createdAt: now,
            updatedAt: now,
        };
        await this.col(userId).doc(id).set(entry);
        return entry;
    }
    async updateAnalysis(userId, entryId, sentiment, analysis) {
        await this.col(userId).doc(entryId).update({
            sentiment,
            analysis,
            updatedAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
    async getEntryById(userId, entryId) {
        const doc = await this.col(userId).doc(entryId).get();
        return doc.exists ? doc.data() : null;
    }
    /**
     * Paginated list with cursor-based pagination — avoids offset scans.
     * Always include index on (userId, createdAt DESC) in Firestore indexes.
     */
    async listEntries(userId, limit = constants_1.PAGINATION.DEFAULT_LIMIT, cursor, tag) {
        let query = this.col(userId)
            .orderBy("createdAt", "desc")
            .limit(limit + 1); // fetch one extra to determine if there's a next page
        if (tag) {
            query = query.where("tags", "array-contains", tag);
        }
        if (cursor) {
            // cursor is the createdAt timestamp of last item
            const cursorDoc = await this.col(userId).doc(cursor).get();
            if (cursorDoc.exists) {
                query = query.startAfter(cursorDoc);
            }
        }
        const snapshot = await query.get();
        const docs = snapshot.docs;
        const hasMore = docs.length > limit;
        const entries = docs.slice(0, limit).map((d) => d.data());
        const nextCursor = hasMore ? entries[entries.length - 1]?.id : undefined;
        return { entries, nextCursor };
    }
    /**
     * Batch delete multiple entries — avoids N individual deletes.
     */
    async deleteEntries(userId, entryIds) {
        const ops = entryIds.map((id) => (batch) => {
            batch.delete(this.col(userId).doc(id));
        });
        await (0, firestore_client_1.executeBatch)(ops);
    }
}
exports.JournalRepository = JournalRepository;
exports.journalRepository = new JournalRepository();
//# sourceMappingURL=journal.repository.js.map