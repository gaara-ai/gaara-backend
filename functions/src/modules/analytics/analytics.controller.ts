import express, { Router } from "express";
import { authMiddleware, AuthenticatedRequest } from "../../shared/middleware/auth.middleware";
import { rateLimitMiddleware } from "../../shared/middleware/rate_limit.middleware";
import { errorMiddleware } from "../../shared/middleware/error.middleware";
import { analyticsService } from "./analytics.service";
import { HTTP_STATUS } from "../../shared/constants";

export function createAnalyticsRouter(): Router {
  const router = Router();

  router.use(authMiddleware as express.RequestHandler);
  router.use(rateLimitMiddleware() as express.RequestHandler);

  // GET /analytics/dashboard — full dashboard summary
  router.get("/dashboard", async (req: AuthenticatedRequest, res, next) => {
    try {
      const summary = await analyticsService.getDashboardSummary(req.user!.uid);
      res.status(HTTP_STATUS.OK).json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  });

  // POST /analytics/weekly — trigger weekly summary build (or call via scheduler)
  router.post("/weekly", async (req: AuthenticatedRequest, res, next) => {
    try {
      const summary = await analyticsService.buildWeeklySummary(req.user!.uid);
      res.status(HTTP_STATUS.CREATED).json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  });

  // POST /analytics/event — track a custom event
  router.post("/event", async (req: AuthenticatedRequest, res, next) => {
    try {
      const { eventType, metadata } = req.body as {
        eventType: string;
        metadata?: Record<string, unknown>;
      };
      await analyticsService.trackEvent({
        userId: req.user!.uid,
        eventType: eventType as Parameters<typeof analyticsService.trackEvent>[0]["eventType"],
        metadata,
      });
      res.status(HTTP_STATUS.OK).json({ success: true });
    } catch (err) {
      next(err);
    }
  });

  router.use(errorMiddleware as express.ErrorRequestHandler);
  return router;
}