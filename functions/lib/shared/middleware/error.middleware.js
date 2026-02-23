"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = errorMiddleware;
const logger_1 = require("../logger/logger");
const utils_1 = require("../utils");
const constants_1 = require("../constants");
function errorMiddleware(err, req, res, _next) {
    if (err instanceof utils_1.AppError) {
        logger_1.logger.warn("Application error", {
            code: err.code,
            message: err.message,
            statusCode: err.statusCode,
            path: req.path,
        });
        res.status(err.statusCode).json((0, utils_1.buildErrorResponse)(err));
        return;
    }
    logger_1.logger.error("Unhandled error", {
        error: String(err),
        stack: err instanceof Error ? err.stack : undefined,
        path: req.path,
        method: req.method,
    });
    res.status(constants_1.HTTP_STATUS.INTERNAL_SERVER_ERROR).json((0, utils_1.buildErrorResponse)(err));
}
//# sourceMappingURL=error.middleware.js.map