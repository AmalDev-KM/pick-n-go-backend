import type { Request, Response } from "express";
import { AppError } from "../../../utils/AppError.js";
import { sendSuccess } from "../../../utils/apiResponse.js";
import { ADMIN_COOKIES, clearAuthCookies, setAuthCookies } from "../../../utils/authCookies.js";
import {
  getCurrentUser,
  loginUser,
  logoutSession,
  refreshSession,
} from "../../auth/services/auth.service.js";
import { withLoginThrottle } from "../services/loginThrottle.service.js";

/** Refresh token from the admin cookie first, then from the JSON body. */
const readRefreshToken = (req: Request): string | undefined =>
  req.cookies?.[ADMIN_COOKIES.refreshName] || req.body?.refreshToken;

export const adminLogin = async (req: Request, res: Response) => {
  const { email, password, rememberMe } = req.body;
  const { user, tokens } = await withLoginThrottle(email, req.ip ?? "unknown", () =>
    loginUser({ email, password }, "admin", rememberMe)
  );
  setAuthCookies(res, ADMIN_COOKIES, tokens, rememberMe);
  sendSuccess(req, res, 200, "Login successful", { user, tokens });
};

export const adminRefreshToken = async (req: Request, res: Response) => {
  const token = readRefreshToken(req);
  if (!token) {
    throw new AppError(401, "Refresh token is required");
  }

  const { tokens, persistent } = await refreshSession(token, "admin");
  setAuthCookies(res, ADMIN_COOKIES, tokens, persistent);
  sendSuccess(req, res, 200, "Token refreshed successfully", { tokens });
};

export const adminLogout = async (req: Request, res: Response) => {
  await logoutSession(readRefreshToken(req));
  clearAuthCookies(res, ADMIN_COOKIES);
  sendSuccess(req, res, 200, "Logged out successfully");
};

export const adminMe = async (req: Request, res: Response) => {
  const user = await getCurrentUser(req.user!.id);
  sendSuccess(req, res, 200, "Current admin fetched successfully", { user });
};
