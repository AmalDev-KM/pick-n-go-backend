import type { CookieOptions, Response } from "express";
import { isProduction } from "../config/jwt.js";

export const ACCESS_TOKEN_COOKIE = "accessToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";

// The refresh token is only sent to the auth endpoints that need it.
const REFRESH_TOKEN_PATH = "/api/auth";

const baseOptions: CookieOptions = {
  httpOnly: true, // not readable from page JavaScript
  secure: isProduction, // HTTPS only in production; allows http://localhost in development
  sameSite: "lax",
};

export const setAuthCookies = (
  res: Response,
  tokens: {
    accessToken: string;
    accessTokenExpiresAt: Date;
    refreshToken: string;
    refreshTokenExpiresAt: Date;
  }
): void => {
  res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...baseOptions,
    path: "/",
    expires: tokens.accessTokenExpiresAt,
  });
  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...baseOptions,
    path: REFRESH_TOKEN_PATH,
    expires: tokens.refreshTokenExpiresAt,
  });
};

export const clearAuthCookies = (res: Response): void => {
  res.clearCookie(ACCESS_TOKEN_COOKIE, { ...baseOptions, path: "/" });
  res.clearCookie(REFRESH_TOKEN_COOKIE, { ...baseOptions, path: REFRESH_TOKEN_PATH });
};
