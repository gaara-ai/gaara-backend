import express, { Router } from "express";
import { z, ZodError } from "zod";
import { authMiddleware, AuthenticatedRequest } from "../../shared/middleware/auth.middleware";
import { rateLimitMiddleware } from "../../shared/middleware/rate_limit.middleware";
import { errorMiddleware } from "../../shared/middleware/error.middleware";
import { chatbotService } from "./chatbot.service";
import { HTTP_STATUS } from "../../shared/constants";
import { ValidationError } from "../../shared/utils";

const sendMessageSchema = z.object({
  message: z.string().min(1).max(2000).trim(),
  sessionId: z.string().uuid().optional(),
});

export function createChatbotRouter(): Router {
  const router = Router();

  router.use(authMiddleware as express.RequestHandler);
  router.use(rateLimitMiddleware() as express.RequestHandler);

  // POST /chatbot/message — send a message (creates session if no sessionId)
  router.post("/message", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = sendMessageSchema.parse(req.body);
      const result = await chatbotService.sendMessage(req.user!.uid, input);
      res.status(HTTP_STATUS.OK).json({ success: true, data: result });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // GET /chatbot/sessions — list all sessions
  router.get("/sessions", async (req: AuthenticatedRequest, res, next) => {
    try {
      const sessions = await chatbotService.listSessions(req.user!.uid);
      res.status(HTTP_STATUS.OK).json({ success: true, data: sessions });
    } catch (err) {
      next(err);
    }
  });

  // GET /chatbot/sessions/:sessionId — get session with messages
  router.get("/sessions/:sessionId", async (req: AuthenticatedRequest, res, next) => {
    try {
      const session = await chatbotService.getSession(req.user!.uid, req.params.sessionId);
      res.status(HTTP_STATUS.OK).json({ success: true, data: session });
    } catch (err) {
      next(err);
    }
  });

  // DELETE /chatbot/sessions/:sessionId — close/archive session
  router.delete("/sessions/:sessionId", async (req: AuthenticatedRequest, res, next) => {
    try {
      await chatbotService.closeSession(req.user!.uid, req.params.sessionId);
      res.status(HTTP_STATUS.OK).json({ success: true, message: "Session closed" });
    } catch (err) {
      next(err);
    }
  });

  router.use(errorMiddleware as express.ErrorRequestHandler);
  return router;
}