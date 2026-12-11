import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";

/**
 * Validates req.body against a Zod schema. On success req.body is replaced
 * with the parsed (trimmed, normalised) data; on failure a 400 is returned
 * listing every invalid field.
 */
export const validateBody =
  (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      return next(new AppError(400, "Validation failed", { errors }));
    }

    req.body = result.data;
    next();
  };
