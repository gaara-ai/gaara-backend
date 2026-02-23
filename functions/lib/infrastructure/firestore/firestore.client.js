"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.executeBatch = executeBatch;
const firebase_1 = require("../../config/firebase");
Object.defineProperty(exports, "db", { enumerable: true, get: function () { return firebase_1.db; } });
const logger_1 = require("../../shared/logger/logger");
/**
 * Execute a Firestore batch write safely with error logging.
 * Firestore batches are limited to 500 ops — split if needed.
 */
async function executeBatch(operations) {
    const BATCH_LIMIT = 499;
    const chunks = [];
    for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
        chunks.push(operations.slice(i, i + BATCH_LIMIT));
    }
    for (const chunk of chunks) {
        const batch = firebase_1.db.batch();
        chunk.forEach((op) => op(batch));
        await batch.commit();
        logger_1.logger.debug("Batch committed", { size: chunk.length });
    }
}
//# sourceMappingURL=firestore.client.js.map