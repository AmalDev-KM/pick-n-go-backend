import type { CookieOptions, Response } from "express";
import { isProduction } from "../config/jwt.js";

interface SessionCookies {
  accessName: string;
  accessPath: string;
  refreshName: string;
  /** The refresh token is only sent to the auth endpoints that need it. */
  refreshPath: string;
}

/**
 * Customers/vendors and admins use different cookies, so both can be signed in
 * in the same browser, and admin cookies are only sent to /api/admin.
 */
export const USER_COOKIES: SessionCookies = {
  accessName: "accessToken",
  accessPath: "/",
  refreshName: "refreshToken",
  refreshPath: "/api/auth",
};

export const ADMIN_COOKIES: SessionCookies = {
  accessName: "adminAccessToken",
  accessPath: "/api/admin",
  refreshName: "adminRefreshToken",
  refreshPath: "/api/admin/auth",
};

const baseOptions: CookieOptions = {
  httpOnly: true, // not readable from page JavaScript
  secure: isProduction, // HTTPS only in production; allows http://localhost in development
  sameSite: "lax",
};

/** persistent: false leaves out the expiry, so the browser drops the cookies when it closes. */
export const setAuthCookies = (
  res: Response,
  cookies: SessionCookies,
  tokens: {
    accessToken: string;
    accessTokenExpiresAt: Date;
    refreshToken: string;
    refreshTokenExpiresAt: Date;
  },
  persistent = true
): void => {
  res.cookie(cookies.accessName, tokens.accessToken, {
    ...baseOptions,
    path: cookies.accessPath,
    ...(persistent && { expires: tokens.accessTokenExpiresAt }),
  });
  res.cookie(cookies.refreshName, tokens.refreshToken, {
    ...baseOptions,
    path: cookies.refreshPath,
    ...(persistent && { expires: tokens.refreshTokenExpiresAt }),
  });
};

export const clearAuthCookies = (res: Response, cookies: SessionCookies): void => {
  res.clearCookie(cookies.accessName, { ...baseOptions, path: cookies.accessPath });
  res.clearCookie(cookies.refreshName, { ...baseOptions, path: cookies.refreshPath });
};
