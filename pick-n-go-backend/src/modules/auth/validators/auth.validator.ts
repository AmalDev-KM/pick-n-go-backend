import { z } from "zod";

const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(255, "Email must be at most 255 characters")
  .email("Email must be a valid email address");

export const registerSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: emailField,
  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters")
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
      message: "Password must be at most 72 bytes",
    }),
  userTypeId: z
    .number({ error: "userTypeId must be a number" })
    .int("userTypeId must be an integer")
    .positive("userTypeId must be a positive integer")
    .optional(),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export const verifyEmailSchema = z.object({
  email: emailField,
  otp: z
    .string({ error: "OTP is required" })
    .trim()
    .regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
});

export const resendOtpSchema = z.object({
  email: emailField,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;

/** Refresh token can come from the refreshToken cookie or, for mobile clients, the body. */
export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, "refreshToken cannot be empty").optional(),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
