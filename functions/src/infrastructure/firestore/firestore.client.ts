import { db } from "../../config/firebase";
import { logger } from "../../shared/logger/logger";

// Re-export db with helpers
// TODO: For 1M+ users, consider sharding collections by userId prefix
export { db };

/**
 * Execute a Firestore batch write safely with error logging.
 * Firestore batches are limited to 500 ops — split if needed.
 */
export async function executeBatch(
  operations: Array<(batch: FirebaseFirestore.WriteBatch) => void>
): Promise<void> {
  const BATCH_LIMIT = 499;
  const chunks: Array<Array<(batch: FirebaseFirestore.WriteBatch) => void>> = [];

  for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
    chunks.push(operations.slice(i, i + BATCH_LIMIT));
  }

  for (const chunk of chunks) {
    const batch = db.batch();
    chunk.forEach((op) => op(batch));
    await batch.commit();
    logger.debug("Batch committed", { size: chunk.length });
  }
}
