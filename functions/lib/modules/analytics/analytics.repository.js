"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsRepository = exports.AnalyticsRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const constants_1 = require("../../shared/constants");
const firebase_1 = __importDefault(require("../../config/firebase"));
const uuid_1 = require("uuid");
class AnalyticsRepository {
    analyticsCol(userId) {
        return firestore_client_1.db.collection(constants_1.COLLECTIONS.ANALYTICS).doc(userId).collection("summaries");
    }
    eventsCol(userId) {
        return firestore_client_1.db.collection(constants_1.COLLECTIONS.ANALYTICS).doc(userId).collection("events");
    }
    async recordEvent(event) {
        const id = (0, uuid_1.v4)();
        await this.eventsCol(event.userId).doc(id).set({
            ...event,
            occurredAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
    /**
     * Batch record multiple events at once (e.g., session end summary).
     */
    async recordEventsBatch(events) {
        const now = firebase_1.default.firestore.Timestamp.now();
        const ops = events.map((evt) => (batch) => {
            const ref = this.eventsCol(evt.userId).doc((0, uuid_1.v4)());
            batch.set(ref, { ...evt, occurredAt: now });
        });
        await (0, firestore_client_1.executeBatch)(ops);
    }
    async saveSummary(summary) {
        const docId = `${summary.period}_${summary.periodKey}`;
        await this.analyticsCol(summary.userId).doc(docId).set(summary, { merge: true });
    }
    async getSummary(userId, period, periodKey) {
        const docId = `${period}_${periodKey}`;
        const doc = await this.analyticsCol(userId).doc(docId).get();
        return doc.exists ? doc.data() : null;
    }
    /**
     * Get events for a user within a time range — for aggregation.
     * Paginated to avoid reading unbounded datasets.
     */
    async getEvents(userId, from, to, eventType, limit = 500) {
        let query = this.eventsCol(userId)
            .where("occurredAt", ">=", from)
            .where("occurredAt", "<=", to)
            .orderBy("occurredAt", "desc")
            .limit(limit);
        if (eventType) {
            query = query.where("eventType", "==", eventType);
        }
        const snap = await query.get();
        return snap.docs.map((d) => d.data());
    }
    async getRecentSummaries(userId, limit = 8) {
        const snap = await this.analyticsCol(userId)
            .where("period", "==", "weekly")
            .orderBy("periodKey", "desc")
            .limit(limit)
            .get();
        return snap.docs.map((d) => d.data());
    }
}
exports.AnalyticsRepository = AnalyticsRepository;
exports.analyticsRepository = new AnalyticsRepository();
//# sourceMappingURL=analytics.repository.js.map