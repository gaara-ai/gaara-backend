"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createChatbotRouter = createChatbotRouter;
const express_1 = require("express");
const zod_1 = require("zod");
const auth_middleware_1 = require("../../shared/middleware/auth.middleware");
const rate_limit_middleware_1 = require("../../shared/middleware/rate_limit.middleware");
const error_middleware_1 = require("../../shared/middleware/error.middleware");
const chatbot_service_1 = require("./chatbot.service");
const constants_1 = require("../../shared/constants");
const utils_1 = require("../../shared/utils");
const sendMessageSchema = zod_1.z.object({
    message: zod_1.z.string().min(1).max(2000).trim(),
    sessionId: zod_1.z.string().uuid().optional(),
});
function createChatbotRouter() {
    const router = (0, express_1.Router)();
    router.use(auth_middleware_1.authMiddleware);
    router.use((0, rate_limit_middleware_1.rateLimitMiddleware)());
    // POST /chatbot/message — send a message (creates session if no sessionId)
    router.post("/message", async (req, res, next) => {
        try {
            const input = sendMessageSchema.parse(req.body);
            const result = await chatbot_service_1.chatbotService.sendMessage(req.user.uid, input);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: result });
        }
        catch (err) {
            if (err instanceof zod_1.ZodError)
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            next(err);
        }
    });
    // GET /chatbot/sessions — list all sessions
    router.get("/sessions", async (req, res, next) => {
        try {
            const sessions = await chatbot_service_1.chatbotService.listSessions(req.user.uid);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: sessions });
        }
        catch (err) {
            next(err);
        }
    });
    // GET /chatbot/sessions/:sessionId — get session with messages
    router.get("/sessions/:sessionId", async (req, res, next) => {
        try {
            const session = await chatbot_service_1.chatbotService.getSession(req.user.uid, req.params.sessionId);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: session });
        }
        catch (err) {
            next(err);
        }
    });
    // DELETE /chatbot/sessions/:sessionId — close/archive session
    router.delete("/sessions/:sessionId", async (req, res, next) => {
        try {
            await chatbot_service_1.chatbotService.closeSession(req.user.uid, req.params.sessionId);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, message: "Session closed" });
        }
        catch (err) {
            next(err);
        }
    });
    router.use(error_middleware_1.errorMiddleware);
    return router;
}
//# sourceMappingURL=chatbot.controller.js.map