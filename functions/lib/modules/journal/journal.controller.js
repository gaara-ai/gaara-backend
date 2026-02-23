"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createJournalRouter = createJournalRouter;
exports.createJournalApp = createJournalApp;
const express_1 = __importStar(require("express"));
const auth_middleware_1 = require("../../shared/middleware/auth.middleware");
const rate_limit_middleware_1 = require("../../shared/middleware/rate_limit.middleware");
const error_middleware_1 = require("../../shared/middleware/error.middleware");
const journal_validator_1 = require("./journal.validator");
const journal_service_1 = require("./journal.service");
const logger_1 = require("../../shared/logger/logger");
const constants_1 = require("../../shared/constants");
const zod_1 = require("zod");
const utils_1 = require("../../shared/utils");
function createJournalRouter() {
    const router = (0, express_1.Router)();
    // Apply middleware chain to all journal routes
    router.use(auth_middleware_1.authMiddleware);
    router.use((0, rate_limit_middleware_1.rateLimitMiddleware)());
    // POST /analyze — create & analyze journal entry
    router.post("/analyze", async (req, res, next) => {
        try {
            const input = (0, journal_validator_1.validateCreateJournal)(req.body);
            const userId = req.user.uid;
            logger_1.logger.info("Journal analyze request", { userId });
            const result = await journal_service_1.journalService.analyzeEntry(userId, input);
            res.status(constants_1.HTTP_STATUS.CREATED).json({ success: true, data: result });
        }
        catch (err) {
            if (err instanceof zod_1.ZodError) {
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            }
            next(err);
        }
    });
    // GET /list — paginated list of journal entries
    router.get("/list", async (req, res, next) => {
        try {
            const input = (0, journal_validator_1.validateListJournal)(req.query);
            const userId = req.user.uid;
            const result = await journal_service_1.journalService.listEntries(userId, input);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: result });
        }
        catch (err) {
            if (err instanceof zod_1.ZodError) {
                return next(new utils_1.ValidationError("Validation failed", err.errors));
            }
            next(err);
        }
    });
    // GET /:entryId — get single entry
    router.get("/:entryId", async (req, res, next) => {
        try {
            const userId = req.user.uid;
            const entry = await journal_service_1.journalService.getEntry(userId, req.params.entryId);
            res.status(constants_1.HTTP_STATUS.OK).json({ success: true, data: entry });
        }
        catch (err) {
            next(err);
        }
    });
    router.use(error_middleware_1.errorMiddleware);
    return router;
}
// Express app factory for use in Firebase HTTPS function
function createJournalApp() {
    const app = (0, express_1.default)();
    app.use(express_1.default.json({ limit: "1mb" }));
    app.use("/journal", createJournalRouter());
    app.use(error_middleware_1.errorMiddleware);
    return app;
}
//# sourceMappingURL=journal.controller.js.map