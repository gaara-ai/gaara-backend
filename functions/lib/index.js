"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.scheduledAnalyticsAggregation = exports.scheduledRecommendationRefresh = exports.adminApi = exports.chatbotApi = exports.analyticsApi = exports.habitApi = exports.recommendationApi = exports.journalApi = exports.onUserCreate = void 0;
const functions = __importStar(require("firebase-functions"));
const express_1 = __importDefault(require("express"));
// Initialize Firebase Admin (must be first import)
require("./config/firebase");
// Controllers
const auth_controller_1 = require("./modules/auth/auth.controller");
const journal_controller_1 = require("./modules/journal/journal.controller");
const recommendation_controller_1 = require("./modules/recommendation/recommendation.controller");
const habit_controller_1 = require("./modules/habit/habit.controller");
const analytics_controller_1 = require("./modules/analytics/analytics.controller");
const chatbot_controller_1 = require("./modules/chatbot/chatbot.controller");
const admin_controller_1 = require("./modules/admin/admin.controller");
// Scheduled functions
const scheduler_1 = require("./infrastructure/scheduler");
Object.defineProperty(exports, "scheduledRecommendationRefresh", { enumerable: true, get: function () { return scheduler_1.scheduledRecommendationRefresh; } });
Object.defineProperty(exports, "scheduledAnalyticsAggregation", { enumerable: true, get: function () { return scheduler_1.scheduledAnalyticsAggregation; } });
// ─── Auth Triggers ────────────────────────────────────────────────────────────
exports.onUserCreate = auth_controller_1.onUserCreateHandler;
// ─── Journal API ──────────────────────────────────────────────────────────────
/**
 * Routes: POST /journal/analyze, GET /journal/list, GET /journal/:id
 * For multi-region: functions.region("us-central1","europe-west1").https.onRequest(...)
 */
exports.journalApi = functions.https.onRequest((0, journal_controller_1.createJournalApp)());
// ─── Recommendation API ───────────────────────────────────────────────────────
const recommendationApp = (0, express_1.default)();
recommendationApp.use(express_1.default.json({ limit: "1mb" }));
recommendationApp.use("/recommendations", (0, recommendation_controller_1.createRecommendationRouter)());
exports.recommendationApi = functions.https.onRequest(recommendationApp);
// ─── Habit API ────────────────────────────────────────────────────────────────
const habitApp = (0, express_1.default)();
habitApp.use(express_1.default.json({ limit: "1mb" }));
habitApp.use("/habits", (0, habit_controller_1.createHabitRouter)());
exports.habitApi = functions.https.onRequest(habitApp);
// ─── Analytics API ────────────────────────────────────────────────────────────
const analyticsApp = (0, express_1.default)();
analyticsApp.use(express_1.default.json({ limit: "1mb" }));
analyticsApp.use("/analytics", (0, analytics_controller_1.createAnalyticsRouter)());
exports.analyticsApi = functions.https.onRequest(analyticsApp);
// ─── Chatbot API ──────────────────────────────────────────────────────────────
const chatbotApp = (0, express_1.default)();
chatbotApp.use(express_1.default.json({ limit: "1mb" }));
chatbotApp.use("/chatbot", (0, chatbot_controller_1.createChatbotRouter)());
exports.chatbotApi = functions.https.onRequest(chatbotApp);
// ─── Admin API ────────────────────────────────────────────────────────────────
const adminApp = (0, express_1.default)();
adminApp.use(express_1.default.json({ limit: "1mb" }));
adminApp.use("/admin", (0, admin_controller_1.createAdminRouter)());
exports.adminApi = functions.https.onRequest(adminApp);
//# sourceMappingURL=index.js.map