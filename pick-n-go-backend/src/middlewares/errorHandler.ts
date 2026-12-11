import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import { sendError } from "../utils/apiResponse.js";

/** Handles requests to routes that don't exist. */
export const notFoundHandler = (req: Request, res: Response) => {
  sendError(req, res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};

/** Global error handler: every error leaves the API in the standard envelope. */
export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof AppError) {
    return sendError(req, res, err.statusCode, err.message, err.errors, err.body);
  }

  // Malformed JSON body from express.json()
  if (
    typeof err === "object" &&
    err !== null &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    return sendError(req, res, 400, "Request body contains invalid JSON");
  }

  console.error("Unhandled error:", err);
  return sendError(req, res, 500, "Internal server error");
};
