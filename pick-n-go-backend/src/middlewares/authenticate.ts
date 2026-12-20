import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../modules/auth/services/token.service.js";
import { AppError } from "../utils/AppError.js";
import { ADMIN_COOKIES, USER_COOKIES } from "../utils/authCookies.js";

/**
 * Reads the access token from the "Authorization: Bearer" header first,
 * then from the given cookie, and sets req.user.
 */
const authenticateWith =
  (cookieName: string) => (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const bearerToken = header?.startsWith("Bearer ") ? header.slice(7).trim() : undefined;
    const token = bearerToken || req.cookies?.[cookieName];

    if (!token) {
      return next(new AppError(401, "Authentication required"));
    }

    req.user = verifyAccessToken(token);
    next();
  };

const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  next(req.user?.userType === "admin" ? undefined : new AppError(403, "Admin access required"));
};

/** Protects a route: the user must be logged in. */
export const authenticate = authenticateWith(USER_COOKIES.accessName);

/** Protects an admin route: the user must be logged in as an admin. */
export const authenticateAdmin = [authenticateWith(ADMIN_COOKIES.accessName), requireAdmin];
