import express, { Router } from "express";
import { authMiddleware, AuthenticatedRequest } from "../../shared/middleware/auth.middleware";
import { rateLimitMiddleware } from "../../shared/middleware/rate_limit.middleware";
import { errorMiddleware } from "../../shared/middleware/error.middleware";
import { recommendationService } from "./recommendation.service";
import { HTTP_STATUS } from "../../shared/constants";

export function createRecommendationRouter(): Router {
  const router = Router();
  router.use(authMiddleware as express.RequestHandler);
  router.use(rateLimitMiddleware() as express.RequestHandler);

  // GET /recommendations — get active recommendations
  router.get("/", async (req: AuthenticatedRequest, res, next) => {
    try {
      const recs = await recommendationService.getActiveRecommendations(req.user!.uid);
      res.status(HTTP_STATUS.OK).json({ success: true, data: recs });
    } catch (err) {
      next(err);
    }
  });

  // POST /recommendations/generate
  router.post("/generate", async (req: AuthenticatedRequest, res, next) => {
    try {
      const recs = await recommendationService.generateAndSave({
        userId: req.user!.uid,
        context: req.body.context ?? {},
      });
      res.status(HTTP_STATUS.CREATED).json({ success: true, data: recs });
    } catch (err) {
      next(err);
    }
  });

  router.use(errorMiddleware as express.ErrorRequestHandler);
  return router;
}
