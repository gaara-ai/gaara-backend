"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationRepository = exports.RecommendationRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const constants_1 = require("../../shared/constants");
const firebase_1 = __importDefault(require("../../config/firebase"));
class RecommendationRepository {
    col(userId) {
        return firestore_client_1.db.collection(constants_1.COLLECTIONS.RECOMMENDATIONS).doc(userId).collection("items");
    }
    async saveRecommendations(userId, recs) {
        // Batched write — avoids N individual writes
        const ops = recs.map((rec) => (batch) => {
            batch.set(this.col(userId).doc(rec.id), rec, { merge: true });
        });
        await (0, firestore_client_1.executeBatch)(ops);
    }
    async listActive(userId) {
        const now = firebase_1.default.firestore.Timestamp.now();
        const snap = await this.col(userId)
            .where("expiresAt", ">", now)
            .orderBy("expiresAt")
            .orderBy("score", "desc")
            .limit(20)
            .get();
        return snap.docs.map((d) => d.data());
    }
}
exports.RecommendationRepository = RecommendationRepository;
exports.recommendationRepository = new RecommendationRepository();
//# sourceMappingURL=recommendation.repository.js.map