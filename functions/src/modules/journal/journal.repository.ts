import { db, executeBatch } from "../../infrastructure/firestore/firestore.client";
import { COLLECTIONS, PAGINATION } from "../../shared/constants";
import { JournalEntry, JournalListResult, JournalAnalysis, JournalSentiment } from "./journal.types";
import admin from "../../config/firebase";
import { v4 as uuidv4 } from "uuid";

export class JournalRepository {
  private col(userId: string) {
    // User-scoped subcollection — avoids N+1 cross-user reads
    // Pattern: /journals/{userId}/entries/{entryId}
    return db.collection(COLLECTIONS.JOURNALS).doc(userId).collection("entries");
  }

  async createEntry(
    userId: string,
    data: { text: string; title?: string; tags?: string[] }
  ): Promise<JournalEntry> {
    const id = uuidv4();
    const now = admin.firestore.Timestamp.now();

    const entry: JournalEntry = {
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

  async updateAnalysis(
    userId: string,
    entryId: string,
    sentiment: JournalSentiment,
    analysis: JournalAnalysis
  ): Promise<void> {
    await this.col(userId).doc(entryId).update({
      sentiment,
      analysis,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async getEntryById(userId: string, entryId: string): Promise<JournalEntry | null> {
    const doc = await this.col(userId).doc(entryId).get();
    return doc.exists ? (doc.data() as JournalEntry) : null;
  }

  /**
   * Paginated list with cursor-based pagination — avoids offset scans.
   * Always include index on (userId, createdAt DESC) in Firestore indexes.
   */
  async listEntries(
    userId: string,
    limit = PAGINATION.DEFAULT_LIMIT,
    cursor?: string,
    tag?: string
  ): Promise<JournalListResult> {
    let query = this.col(userId)
      .orderBy("createdAt", "desc")
      .limit(limit + 1); // fetch one extra to determine if there's a next page

    if (tag) {
      query = query.where("tags", "array-contains", tag) as typeof query;
    }

    if (cursor) {
      // cursor is the createdAt timestamp of last item
      const cursorDoc = await this.col(userId).doc(cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc) as typeof query;
      }
    }

    const snapshot = await query.get();
    const docs = snapshot.docs;
    const hasMore = docs.length > limit;

    const entries = docs.slice(0, limit).map((d) => d.data() as JournalEntry);
    const nextCursor = hasMore ? entries[entries.length - 1]?.id : undefined;

    return { entries, nextCursor };
  }

  /**
   * Batch delete multiple entries — avoids N individual deletes.
   */
  async deleteEntries(userId: string, entryIds: string[]): Promise<void> {
    const ops = entryIds.map((id) => (batch: FirebaseFirestore.WriteBatch) => {
      batch.delete(this.col(userId).doc(id));
    });
    await executeBatch(ops);
  }
}

export const journalRepository = new JournalRepository();
