"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAdminRouter = createAdminRouter;
const express_1 = require("express");
const zod_1 = require("zod");
const auth_middleware_1 = require("../../shared/middleware/auth.middleware");
const rate_limit_middleware_1 = require("../../shared/middleware/rate_limit.middleware");
const error_middleware_1 = require("../../shared/middleware/error.middleware");
const admin_service_1 = require("./admin.service");
const constants_1 = require("../../shared/constants");
const utils_1 = require("../../shared/utils");
const setRoleSchema = zod_1.z.object({
    uid: zod_1.z.string().min(1),
    role: zod_1.z.enum(["user", "admin", "moderator"]),
});
const banSchema = zod_1.z.object({
    uid: zod_1.z.string().min(1),
    reason: zod_1.z.string().min(1).max(500),
});
function createAdminRouter() {
    const router = (0, express_1.Router)();
    // All admin routes require valid auth AND admin role
    router.use(auth_middleware_1.authMiddleware);
    router.use((0, auth_middleware_1.requireRole)("admin"));
    router.use((0, rate_limit_middleware_1.rateLimitMiddleware)(10)); // stricter limit for admin actions
    // GET /admin/users — list all users (paginated)
    router.get("/users", async (req, res, next) => {
        try {
            const limit = parseInt(req.query.limit) || 100;
            const pageToken = req.query.pageToken;
            const result = await admin_service_1.adminService.listUsers(limit, pageToken);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: result });
        }
        catch (err) {
            next(err);
        }
    });
    // GET /admin/stats — platform-wide statistics
    router.get("/stats", async (_req, res, next) => {
        try {
            const stats = await admin_service_1.adminService.getPlatformStats();
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: stats });
        }
        catch (err) {
            next(err);
        }
    });
    // PATCH /admin/users/role — change a user's role
    router.patch("/users/role", async (req, res, next) => {
        try {
            const input = setRoleSchema.parse(req.body);
            await admin_service_1.adminService.setRole(input);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, message: "Role updated" });
        }
        catch (err) {
            if (err instanceof zod_1.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // POST /admin/users/ban — disable (ban) a user
    router.post("/users/ban", async (req, res, next) => {
        try {
            const input = banSchema.parse(req.body);
            await admin_service_1.adminService.banUser(input);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, message: "User banned" });
        }
        catch (err) {
            if (err instanceof zod_1.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // POST /admin/users/unban — re-enable a user
    router.post("/users/unban", async (req, res, next) => {
        try {
            const { uid } = zod_1.z.object({ uid: zod_1.z.string().min(1) }).parse(req.body);
            await admin_service_1.adminService.unbanUser(uid);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, message: "User unbanned" });
        }
        catch (err) {
            if (err instanceof zod_1.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // DELETE /admin/users/:uid — permanently delete a user
    router.delete("/users/:uid", async (req, res, next) => {
        try {
            await admin_service_1.adminService.deleteUser(req.params.uid);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, message: "User deleted" });
        }
        catch (err) {
            next(err);
        }
    });
    router.use(error_middleware_1.errorMiddleware);
    return router;
}
//# sourceMappingURL=admin.controller.js.map