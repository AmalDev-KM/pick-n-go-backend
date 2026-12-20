import { api, type ApiResponse } from "../../../api/client";

export interface UserType {
  id: number;
  name: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  userType: UserType;
  isEmailVerified: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  user: User;
  verificationEmailSent: boolean;
  otpExpiresInSeconds: number | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** Seconds the backend makes a user wait between OTP emails. */
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

const unwrap = <T>(response: { data: ApiResponse<T> }): T => response.data.body as T;

export const authApi = {
  /** Customer registration: userTypeId is left out, so the backend uses "customer". */
  register: (input: RegisterInput) =>
    api.post<ApiResponse<RegisterResult>>("/api/auth/register", input).then(unwrap),

  verifyEmail: (email: string, otp: string) =>
    api
      .post<ApiResponse<{ user: User }>>("/api/auth/verify-email", { email, otp })
      .then(unwrap),

  resendOtp: (email: string) =>
    api
      .post<ApiResponse<{ otpExpiresInSeconds: number }>>("/api/auth/resend-otp", { email })
      .then(unwrap),

  /** Sets the auth cookies; the tokens in the body are not stored by the web app. */
  login: (input: LoginInput) =>
    api.post<ApiResponse<{ user: User }>>("/api/auth/login", input).then(unwrap),

  logout: () => api.post<ApiResponse<null>>("/api/auth/logout"),

  me: () => api.get<ApiResponse<{ user: User }>>("/api/auth/me").then(unwrap),
};
