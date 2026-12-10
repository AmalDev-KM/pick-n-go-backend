import type { Request, Response } from "express";
import type { FieldError } from "./AppError.js";

/**
 * The single response envelope used by every endpoint in the system.
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  body: T | null;
  errors: FieldError[] | null;
  timestamp: string;
  path: string;
}

const buildResponse = <T>(
  req: Request,
  statusCode: number,
  message: string,
  body: T | null,
  errors: FieldError[] | null
): ApiResponse<T> => ({
  success: statusCode < 400,
  statusCode,
  message,
  body,
  errors,
  timestamp: new Date().toISOString(),
  path: req.originalUrl,
});

export const sendSuccess = <T>(
  req: Request,
  res: Response,
  statusCode: number,
  message: string,
  body: T | null = null
): Response =>
  res.status(statusCode).json(buildResponse(req, statusCode, message, body, null));

export const sendError = (
  req: Request,
  res: Response,
  statusCode: number,
  message: string,
  errors: FieldError[] | null = null,
  body: unknown = null
): Response =>
  res.status(statusCode).json(buildResponse(req, statusCode, message, body, errors));
