import express, { Router } from "express";
import { z, ZodError } from "zod";
import { authMiddleware, requireRole, AuthenticatedRequest } from "../../shared/middleware/auth.middleware";
import { rateLimitMiddleware } from "../../shared/middleware/rate_limit.middleware";
import { errorMiddleware } from "../../shared/middleware/error.middleware";
import { adminService } from "./admin.service";
import { HTTP_STATUS } from "../../shared/constants";
import { ValidationError } from "../../shared/utils";

const setRoleSchema = z.object({
  uid: z.string().min(1),
  role: z.enum(["user", "admin", "moderator"]),
});

const banSchema = z.object({
  uid: z.string().min(1),
  reason: z.string().min(1).max(500),
});

export function createAdminRouter(): Router {
  const router = Router();

  // All admin routes require valid auth AND admin role
  router.use(authMiddleware as express.RequestHandler);
  router.use(requireRole("admin") as express.RequestHandler);
  router.use(rateLimitMiddleware(10) as express.RequestHandler); // stricter limit for admin actions

  // GET /admin/users — list all users (paginated)
  router.get("/users", async (req: AuthenticatedRequest, res, next) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const pageToken = req.query.pageToken as string | undefined;
      const result = await adminService.listUsers(limit, pageToken);
      res.status(HTTP_STATUS.OK).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  });

  // GET /admin/stats — platform-wide statistics
  router.get("/stats", async (_req, res, next) => {
    try {
      const stats = await adminService.getPlatformStats();
      res.status(HTTP_STATUS.OK).json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  });

  // PATCH /admin/users/role — change a user's role
  router.patch("/users/role", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = setRoleSchema.parse(req.body);
      await adminService.setRole(input);
      res.status(HTTP_STATUS.OK).json({ success: true, message: "Role updated" });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // POST /admin/users/ban — disable (ban) a user
  router.post("/users/ban", async (req: AuthenticatedRequest, res, next) => {
    try {
      const input = banSchema.parse(req.body);
      await adminService.banUser(input);
      res.status(HTTP_STATUS.OK).json({ success: true, message: "User banned" });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // POST /admin/users/unban — re-enable a user
  router.post("/users/unban", async (req: AuthenticatedRequest, res, next) => {
    try {
      const { uid } = z.object({ uid: z.string().min(1) }).parse(req.body);
      await adminService.unbanUser(uid);
      res.status(HTTP_STATUS.OK).json({ success: true, message: "User unbanned" });
    } catch (err) {
      if (err instanceof ZodError) return next(new ValidationError("Validation failed", err.errors));
      next(err);
    }
  });

  // DELETE /admin/users/:uid — permanently delete a user
  router.delete("/users/:uid", async (req: AuthenticatedRequest, res, next) => {
    try {
      await adminService.deleteUser(req.params.uid);
      res.status(HTTP_STATUS.OK).json({ success: true, message: "User deleted" });
    } catch (err) {
      next(err);
    }
  });

  router.use(errorMiddleware as express.ErrorRequestHandler);
  return router;
}