import * as functions from "firebase-functions";
import { logger } from "../../shared/logger/logger";

// TODO: Add Pub/Sub or Cloud Tasks triggers for background jobs
// e.g., daily recommendation refresh, analytics aggregation

export const scheduledRecommendationRefresh = functions.pubsub
  .schedule("every 24 hours")
  .onRun(async (_context) => {
    logger.info("Scheduled recommendation refresh started");
    // TODO: Trigger recommendation.service.refreshAll()
  });

export const scheduledAnalyticsAggregation = functions.pubsub
  .schedule("every 60 minutes")
  .onRun(async (_context) => {
    logger.info("Scheduled analytics aggregation started");
    // TODO: Aggregate analytics data
  });
