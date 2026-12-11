import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../modules/auth/services/token.service.js";
import { AppError } from "../utils/AppError.js";
import { ACCESS_TOKEN_COOKIE } from "../utils/authCookies.js";

/**
 * Protects a route. Reads the access token from the "Authorization: Bearer"
 * header first, then from the accessToken cookie, and sets req.user.
 */
export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith("Bearer ") ? header.slice(7).trim() : undefined;
  const token = bearerToken || req.cookies?.[ACCESS_TOKEN_COOKIE];

  if (!token) {
    return next(new AppError(401, "Authentication required"));
  }

  req.user = verifyAccessToken(token);
  next();
};
