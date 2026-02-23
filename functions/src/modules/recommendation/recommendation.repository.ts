import { db, executeBatch } from "../../infrastructure/firestore/firestore.client";
import { COLLECTIONS } from "../../shared/constants";
import { Recommendation } from "./recommendation.types";
import admin from "../../config/firebase";

export class RecommendationRepository {
  private col(userId: string) {
    return db.collection(COLLECTIONS.RECOMMENDATIONS).doc(userId).collection("items");
  }

  async saveRecommendations(userId: string, recs: Recommendation[]): Promise<void> {
    // Batched write — avoids N individual writes
    const ops = recs.map((rec) => (batch: FirebaseFirestore.WriteBatch) => {
      batch.set(this.col(userId).doc(rec.id), rec, { merge: true });
    });
    await executeBatch(ops);
  }

  async listActive(userId: string): Promise<Recommendation[]> {
    const now = admin.firestore.Timestamp.now();
    const snap = await this.col(userId)
      .where("expiresAt", ">", now)
      .orderBy("expiresAt")
      .orderBy("score", "desc")
      .limit(20)
      .get();

    return snap.docs.map((d) => d.data() as Recommendation);
  }
}

export const recommendationRepository = new RecommendationRepository();
