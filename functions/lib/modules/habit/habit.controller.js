"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHabitRouter = createHabitRouter;
const express_1 = require("express");
const zod_1 = require("zod");
const auth_middleware_1 = require("../../shared/middleware/auth.middleware");
const rate_limit_middleware_1 = require("../../shared/middleware/rate_limit.middleware");
const error_middleware_1 = require("../../shared/middleware/error.middleware");
const habit_service_1 = require("./habit.service");
const constants_1 = require("../../shared/constants");
const utils_1 = require("../../shared/utils");
const zod_2 = require("zod");
// ─── Validators ───────────────────────────────────────────────────────────────
const createHabitSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(100).trim(),
    description: zod_1.z.string().max(500).trim().optional(),
    frequency: zod_1.z.enum(["daily", "weekly", "monthly"]),
    targetCount: zod_1.z.number().int().min(1).max(100),
    color: zod_1.z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    icon: zod_1.z.string().max(50).optional(),
});
const logHabitSchema = zod_1.z.object({
    note: zod_1.z.string().max(500).optional(),
});
// ─── Router ───────────────────────────────────────────────────────────────────
function createHabitRouter() {
    const router = (0, express_1.Router)();
    router.use(auth_middleware_1.authMiddleware);
    router.use((0, rate_limit_middleware_1.rateLimitMiddleware)());
    // POST /habits — create a new habit
    router.post("/", async (req, res, next) => {
        try {
            const input = createHabitSchema.parse(req.body);
            const habit = await habit_service_1.habitService.createHabit(req.user.uid, input);
            res.status(constants_1.HTTP_STATUS.CREATED).json({ success: true, data: habit });
        }
        catch (err) {
            if (err instanceof zod_2.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // GET /habits — list all active habits
    router.get("/", async (req, res, next) => {
        try {
            const habits = await habit_service_1.habitService.listHabits(req.user.uid);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: habits });
        }
        catch (err) {
            next(err);
        }
    });
    // GET /habits/:habitId — get single habit
    router.get("/:habitId", async (req, res, next) => {
        try {
            const habit = await habit_service_1.habitService.getHabit(req.user.uid, req.params.habitId);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: habit });
        }
        catch (err) {
            next(err);
        }
    });
    // PATCH /habits/:habitId — update habit
    router.patch("/:habitId", async (req, res, next) => {
        try {
            const input = createHabitSchema.partial().parse(req.body);
            const habit = await habit_service_1.habitService.updateHabit(req.user.uid, req.params.habitId, input);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: habit });
        }
        catch (err) {
            if (err instanceof zod_2.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // DELETE /habits/:habitId — soft delete (deactivate) habit
    router.delete("/:habitId", async (req, res, next) => {
        try {
            await habit_service_1.habitService.deleteHabit(req.user.uid, req.params.habitId);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, message: "Habit deactivated" });
        }
        catch (err) {
            next(err);
        }
    });
    // POST /habits/:habitId/log — log a completion
    router.post("/:habitId/log", async (req, res, next) => {
        try {
            const input = logHabitSchema.parse(req.body);
            const log = await habit_service_1.habitService.logCompletion(req.user.uid, {
                habitId: req.params.habitId,
                note: input.note,
            });
            res.status(constants_1.HTTP_STATUS.CREATED).json({ success: true, data: log });
        }
        catch (err) {
            if (err instanceof zod_2.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // GET /habits/:habitId/stats — get streak & stats
    router.get("/:habitId/stats", async (req, res, next) => {
        try {
            const stats = await habit_service_1.habitService.getStats(req.user.uid, req.params.habitId);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: stats });
        }
        catch (err) {
            next(err);
        }
    });
    router.use(error_middleware_1.errorMiddleware);
    return router;
}
//# sourceMappingURL=habit.controller.js.map