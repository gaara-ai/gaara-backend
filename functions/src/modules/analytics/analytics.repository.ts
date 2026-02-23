import { db, executeBatch } from "../../infrastructure/firestore/firestore.client";
import { COLLECTIONS } from "../../shared/constants";
import { UserAnalytics, AggregateEvent } from "./analytics.types";
import admin from "../../config/firebase";
import { v4 as uuidv4 } from "uuid";

export class AnalyticsRepository {
  private analyticsCol(userId: string) {
    return db.collection(COLLECTIONS.ANALYTICS).doc(userId).collection("summaries");
  }

  private eventsCol(userId: string) {
    return db.collection(COLLECTIONS.ANALYTICS).doc(userId).collection("events");
  }

  async recordEvent(event: Omit<AggregateEvent, "occurredAt">): Promise<void> {
    const id = uuidv4();
    await this.eventsCol(event.userId).doc(id).set({
      ...event,
      occurredAt: admin.firestore.Timestamp.now(),
    });
  }

  /**
   * Batch record multiple events at once (e.g., session end summary).
   */
  async recordEventsBatch(events: Array<Omit<AggregateEvent, "occurredAt">>): Promise<void> {
    const now = admin.firestore.Timestamp.now();
    const ops = events.map((evt) => (batch: FirebaseFirestore.WriteBatch) => {
      const ref = this.eventsCol(evt.userId).doc(uuidv4());
      batch.set(ref, { ...evt, occurredAt: now });
    });
    await executeBatch(ops);
  }

  async saveSummary(summary: UserAnalytics): Promise<void> {
    const docId = `${summary.period}_${summary.periodKey}`;
    await this.analyticsCol(summary.userId).doc(docId).set(summary, { merge: true });
  }

  async getSummary(userId: string, period: string, periodKey: string): Promise<UserAnalytics | null> {
    const docId = `${period}_${periodKey}`;
    const doc = await this.analyticsCol(userId).doc(docId).get();
    return doc.exists ? (doc.data() as UserAnalytics) : null;
  }

  /**
   * Get events for a user within a time range — for aggregation.
   * Paginated to avoid reading unbounded datasets.
   */
  async getEvents(
    userId: string,
    from: FirebaseFirestore.Timestamp,
    to: FirebaseFirestore.Timestamp,
    eventType?: AggregateEvent["eventType"],
    limit = 500
  ): Promise<AggregateEvent[]> {
    let query = this.eventsCol(userId)
      .where("occurredAt", ">=", from)
      .where("occurredAt", "<=", to)
      .orderBy("occurredAt", "desc")
      .limit(limit) as FirebaseFirestore.Query;

    if (eventType) {
      query = query.where("eventType", "==", eventType);
    }

    const snap = await query.get();
    return snap.docs.map((d) => d.data() as AggregateEvent);
  }

  async getRecentSummaries(userId: string, limit = 8): Promise<UserAnalytics[]> {
    const snap = await this.analyticsCol(userId)
      .where("period", "==", "weekly")
      .orderBy("periodKey", "desc")
      .limit(limit)
      .get();
    return snap.docs.map((d) => d.data() as UserAnalytics);
  }
}

export const analyticsRepository = new AnalyticsRepository();