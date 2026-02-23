import { Request, Response, NextFunction } from "express";
import { logger } from "../logger/logger";
import { AppError, buildErrorResponse } from "../utils";
import { HTTP_STATUS } from "../constants";

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    logger.warn("Application error", {
      code: err.code,
      message: err.message,
      statusCode: err.statusCode,
      path: req.path,
    });
    res.status(err.statusCode).json(buildErrorResponse(err));
    return;
  }

  logger.error("Unhandled error", {
    error: String(err),
    stack: err instanceof Error ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(buildErrorResponse(err));
}
