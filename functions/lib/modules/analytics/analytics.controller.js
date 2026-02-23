"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAnalyticsRouter = createAnalyticsRouter;
const express_1 = require("express");
const auth_middleware_1 = require("../../shared/middleware/auth.middleware");
const rate_limit_middleware_1 = require("../../shared/middleware/rate_limit.middleware");
const error_middleware_1 = require("../../shared/middleware/error.middleware");
const analytics_service_1 = require("./analytics.service");
const constants_1 = require("../../shared/constants");
function createAnalyticsRouter() {
    const router = (0, express_1.Router)();
    router.use(auth_middleware_1.authMiddleware);
    router.use((0, rate_limit_middleware_1.rateLimitMiddleware)());
    // GET /analytics/dashboard — full dashboard summary
    router.get("/dashboard", async (req, res, next) => {
        try {
            const summary = await analytics_service_1.analyticsService.getDashboardSummary(req.user.uid);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: summary });
        }
        catch (err) {
            next(err);
        }
    });
    // POST /analytics/weekly — trigger weekly summary build (or call via scheduler)
    router.post("/weekly", async (req, res, next) => {
        try {
            const summary = await analytics_service_1.analyticsService.buildWeeklySummary(req.user.uid);
            res.status(constants_1.HTTP_STATUS.CREATED).json({ success: true, data: summary });
        }
        catch (err) {
            next(err);
        }
    });
    // POST /analytics/event — track a custom event
    router.post("/event", async (req, res, next) => {
        try {
            const { eventType, metadata } = req.body;
            await analytics_service_1.analyticsService.trackEvent({
                userId: req.user.uid,
                eventType: eventType,
                metadata,
            });
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true });
        }
        catch (err) {
            next(err);
        }
    });
    router.use(error_middleware_1.errorMiddleware);
    return router;
}
//# sourceMappingURL=analytics.controller.js.map