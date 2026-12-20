import type { Request, Response } from "express";
import { AppError } from "../../../utils/AppError.js";
import { sendSuccess } from "../../../utils/apiResponse.js";
import { clearAuthCookies, setAuthCookies, USER_COOKIES } from "../../../utils/authCookies.js";
import {
  getCurrentUser,
  loginUser,
  logoutSession,
  refreshSession,
  registerUser,
  resendVerificationOtp,
  verifyEmail,
} from "../services/auth.service.js";
import { OTP_EXPIRY_SECONDS } from "../services/otp.service.js";

/** Refresh token from the cookie first, then from the JSON body. */
const readRefreshToken = (req: Request): string | undefined =>
  req.cookies?.[USER_COOKIES.refreshName] || req.body?.refreshToken;

export const register = async (req: Request, res: Response) => {
  const { user, verificationEmailSent } = await registerUser(req.body);

  const message = verificationEmailSent
    ? "User registered successfully. A verification OTP has been sent to your email"
    : "User registered successfully, but the verification email could not be sent. Please use resend OTP";

  sendSuccess(req, res, 201, message, {
    user,
    verificationEmailSent,
    otpExpiresInSeconds: verificationEmailSent ? OTP_EXPIRY_SECONDS : null,
  });
};

export const verifyEmailHandler = async (req: Request, res: Response) => {
  const user = await verifyEmail(req.body);
  sendSuccess(req, res, 200, "Email verified successfully", { user });
};

export const resendOtp = async (req: Request, res: Response) => {
  await resendVerificationOtp(req.body);
  sendSuccess(req, res, 200, "A new verification OTP has been sent to your email", {
    otpExpiresInSeconds: OTP_EXPIRY_SECONDS,
  });
};

export const login = async (req: Request, res: Response) => {
  const { user, tokens } = await loginUser(req.body, "user");
  setAuthCookies(res, USER_COOKIES, tokens);
  sendSuccess(req, res, 200, "Login successful", { user, tokens });
};

export const refreshToken = async (req: Request, res: Response) => {
  const token = readRefreshToken(req);
  if (!token) {
    throw new AppError(401, "Refresh token is required");
  }

  const { tokens } = await refreshSession(token, "user");
  setAuthCookies(res, USER_COOKIES, tokens);
  sendSuccess(req, res, 200, "Token refreshed successfully", { tokens });
};

export const logout = async (req: Request, res: Response) => {
  await logoutSession(readRefreshToken(req));
  clearAuthCookies(res, USER_COOKIES);
  sendSuccess(req, res, 200, "Logged out successfully");
};

export const me = async (req: Request, res: Response) => {
  const user = await getCurrentUser(req.user!.id);
  sendSuccess(req, res, 200, "Current user fetched successfully", { user });
};
