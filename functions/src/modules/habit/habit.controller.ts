import express, { Router } from "express";
import { z } from "zod";
import { authMiddleware, AuthenticatedRequest } from "../../shared/middleware/auth.middleware";
import { rateLimitMiddleware } from "../../shared/middleware/rate_limit.middleware";
import { errorMiddleware } from "../../shared/middleware/error.middleware";
import { habitService } from "./habit.service";
import { HTTP_STATUS } from "../../shared/constants";
import { ValidationError } from "../../shared/utils";
import { ZodError } from "zod";

// ─── Validators ───────────────────────────────────────────────────────────────

const createHabitSchema = z.object({
  title: z.string().min(1).max(100).trim(),
  description: z.string().max(500).trim().optional(),
  frequency: z.enum(["daily", "weekly", "monthly"]),
  targetCount: z.number().int().min(1).max(100),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().max(50).optional(),
});

const logHabitSchema = z.object({
  note: z.string().max(500).optional(),
});

// ─── Router ───────────────────────────────────────────────────────────────────

export function createHabitRouter(): Router {
  const router = Router();

  router.use(authMiddleware as express.RequestHandler);
  router.use(rateLimitMiddleware() as express.RequestHandler);

  // POST /habits — create a new habit
  router.post("/", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = createHabitSchema.parse(req.body);
      const habit = await habitService.createHabit(req.user!.uid, input);
      res.status(HTTP_STATUS.CREATED).json({ success: true, data: habit });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // GET /habits — list all active habits
  router.get("/", async (req: AuthenticatedRequest, res, next) => {
    try {
      const habits = await habitService.listHabits(req.user!.uid);
      res.status(HTTP_STATUS.OK).json({ success: true, data: habits });
    } catch (err) {
      next(err);
    }
  });

  // GET /habits/:habitId — get single habit
  router.get("/:habitId", async (req: AuthenticatedRequest, res, next) => {
    try {
      const habit = await habitService.getHabit(req.user!.uid, req.params.habitId);
      res.status(HTTP_STATUS.OK).json({ success: true, data: habit });
    } catch (err) {
      next(err);
    }
  });

  // PATCH /habits/:habitId — update habit
  router.patch("/:habitId", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = createHabitSchema.partial().parse(req.body);
      const habit = await habitService.updateHabit(req.user!.uid, req.params.habitId, input);
      res.status(HTTP_STATUS.OK).json({ success: true, data: habit });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // DELETE /habits/:habitId — soft delete (deactivate) habit
  router.delete("/:habitId", async (req: AuthenticatedRequest, res, next) => {
    try {
      await habitService.deleteHabit(req.user!.uid, req.params.habitId);
      res.status(HTTP_STATUS.OK).json({ success: true, message: "Habit deactivated" });
    } catch (err) {
      next(err);
    }
  });

  // POST /habits/:habitId/log — log a completion
  router.post("/:habitId/log", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = logHabitSchema.parse(req.body);
      const log = await habitService.logCompletion(req.user!.uid, {
        habitId: req.params.habitId,
        note: input.note,
      });
      res.status(HTTP_STATUS.CREATED).json({ success: true, data: log });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // GET /habits/:habitId/stats — get streak & stats
  router.get("/:habitId/stats", async (req: AuthenticatedRequest, res, next) => {
    try {
      const stats = await habitService.getStats(req.user!.uid, req.params.habitId);
      res.status(HTTP_STATUS.OK).json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  });

  router.use(errorMiddleware as express.ErrorRequestHandler);
  return router;
}