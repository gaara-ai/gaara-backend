import * as functions from "firebase-functions";
import express from "express";

// Initialize Firebase Admin (must be first import)
import "./config/firebase";

// Controllers
import { onUserCreateHandler } from "./modules/auth/auth.controller";
import { createJournalApp } from "./modules/journal/journal.controller";
import { createRecommendationRouter } from "./modules/recommendation/recommendation.controller";
import { createHabitRouter } from "./modules/habit/habit.controller";
import { createAnalyticsRouter } from "./modules/analytics/analytics.controller";
import { createChatbotRouter } from "./modules/chatbot/chatbot.controller";
import { createAdminRouter } from "./modules/admin/admin.controller";

// Scheduled functions
import {
  scheduledRecommendationRefresh,
  scheduledAnalyticsAggregation,
} from "./infrastructure/scheduler";

// ─── Auth Triggers ────────────────────────────────────────────────────────────

export const onUserCreate = onUserCreateHandler;

// ─── Journal API ──────────────────────────────────────────────────────────────

/**
 * Routes: POST /journal/analyze, GET /journal/list, GET /journal/:id
 * For multi-region: functions.region("us-central1","europe-west1").https.onRequest(...)
 */
export const journalApi = functions.https.onRequest(createJournalApp());

// ─── Recommendation API ───────────────────────────────────────────────────────

const recommendationApp = express();
recommendationApp.use(express.json({ limit: "1mb" }));
recommendationApp.use("/recommendations", createRecommendationRouter() as express.RequestHandler);
export const recommendationApi = functions.https.onRequest(recommendationApp);

// ─── Habit API ────────────────────────────────────────────────────────────────

const habitApp = express();
habitApp.use(express.json({ limit: "1mb" }));
habitApp.use("/habits", createHabitRouter() as express.RequestHandler);
export const habitApi = functions.https.onRequest(habitApp);

// ─── Analytics API ────────────────────────────────────────────────────────────

const analyticsApp = express();
analyticsApp.use(express.json({ limit: "1mb" }));
analyticsApp.use("/analytics", createAnalyticsRouter() as express.RequestHandler);
export const analyticsApi = functions.https.onRequest(analyticsApp);

// ─── Chatbot API ──────────────────────────────────────────────────────────────

const chatbotApp = express();
chatbotApp.use(express.json({ limit: "1mb" }));
chatbotApp.use("/chatbot", createChatbotRouter() as express.RequestHandler);
export const chatbotApi = functions.https.onRequest(chatbotApp);

// ─── Admin API ────────────────────────────────────────────────────────────────

const adminApp = express();
adminApp.use(express.json({ limit: "1mb" }));
adminApp.use("/admin", createAdminRouter() as express.RequestHandler);
export const adminApi = functions.https.onRequest(adminApp);

// ─── Scheduled Jobs ───────────────────────────────────────────────────────────

export { scheduledRecommendationRefresh, scheduledAnalyticsAggregation };