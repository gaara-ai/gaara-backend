"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRecommendationRouter = createRecommendationRouter;
const express_1 = require("express");
const auth_middleware_1 = require("../../shared/middleware/auth.middleware");
const rate_limit_middleware_1 = require("../../shared/middleware/rate_limit.middleware");
const error_middleware_1 = require("../../shared/middleware/error.middleware");
const recommendation_service_1 = require("./recommendation.service");
const constants_1 = require("../../shared/constants");
function createRecommendationRouter() {
    const router = (0, express_1.Router)();
    router.use(auth_middleware_1.authMiddleware);
    router.use((0, rate_limit_middleware_1.rateLimitMiddleware)());
    // GET /recommendations — get active recommendations
    router.get("/", async (req, res, next) => {
        try {
            const recs = await recommendation_service_1.recommendationService.getActiveRecommendations(req.user.uid);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: recs });
        }
        catch (err) {
            next(err);
        }
    });
    // POST /recommendations/generate
    router.post("/generate", async (req, res, next) => {
        try {
            const recs = await recommendation_service_1.recommendationService.generateAndSave({
                userId: req.user.uid,
                context: req.body.context ?? {},
            });
            res.status(constants_1.HTTP_STATUS.CREATED).json({ success: true, data: recs });
        }
        catch (err) {
            next(err);
        }
    });
    router.use(error_middleware_1.errorMiddleware);
    return router;
}
//# sourceMappingURL=recommendation.controller.js.map