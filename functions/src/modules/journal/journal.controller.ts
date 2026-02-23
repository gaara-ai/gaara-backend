import express, { Router } from "express";
import { authMiddleware, AuthenticatedRequest } from "../../shared/middleware/auth.middleware";
import { rateLimitMiddleware } from "../../shared/middleware/rate_limit.middleware";
import { errorMiddleware } from "../../shared/middleware/error.middleware";
import { validateCreateJournal, validateListJournal } from "./journal.validator";
import { journalService } from "./journal.service";
import { logger } from "../../shared/logger/logger";
import {  buildErrorResponse } from "../../shared/utils";
import {HTTP_STATUS} from "../../shared/constants";
import { ZodError } from "zod";
import { ValidationError } from "../../shared/utils";

export function createJournalRouter(): Router {
  const router = Router();

  // Apply middleware chain to all journal routes
  router.use(authMiddleware as express.RequestHandler);
  router.use(rateLimitMiddleware() as express.RequestHandler);

  // POST /analyze — create & analyze journal entry
  router.post("/analyze", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = validateCreateJournal(req.body);
      const userId = req.user!.uid;

      logger.info("Journal analyze request", { userId });
      const result = await journalService.analyzeEntry(userId, input);

      res.status(HTTP_STATUS.CREATED).json({ success: true, data: result });
    } catch (err) {
      if (err instanceof ZodError) {
        return next(new ValidationError("Validation failed", err.errors));
      }
      next(err);
    }
  });

  // GET /list — paginated list of journal entries
  router.get("/list", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = validateListJournal(req.query);
      const userId = req.user!.uid;

      const result = await journalService.listEntries(userId, input);
      res.status(HTTP_STATUS.OK).json({ success: true, data: result });
    } catch (err) {
      if (err instanceof ZodError) {
        return next(new ValidationError("Validation failed", err.errors));
      }
      next(err);
    }
  });

  // GET /:entryId — get single entry
  router.get("/:entryId", async (req: AuthenticatedRequest, res, next) => {
    try {
      const userId = req.user!.uid;
      const entry = await journalService.getEntry(userId, req.params.entryId);
      res.status(HTTP_STATUS.OK).json({ success: true, data: entry });
    } catch (err) {
      next(err);
    }
  });

  router.use(errorMiddleware as express.ErrorRequestHandler);
  return router;
}

// Express app factory for use in Firebase HTTPS function
export function createJournalApp(): express.Application {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use("/journal", createJournalRouter());
  app.use(errorMiddleware as express.ErrorRequestHandler);
  return app;
}
