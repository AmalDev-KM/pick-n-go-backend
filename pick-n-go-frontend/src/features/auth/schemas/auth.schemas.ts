import { z } from "zod";

/*
 * Client-side rules mirror the backend validators
 * (pick-n-go-backend/src/modules/auth/validators/auth.validator.ts),
 * so users see the same limits before the request is sent.
 */

export const NAME_MAX = 100;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

const utf8Bytes = (value: string) => new TextEncoder().encode(value).length;

export const nameField = z
  .string()
  .trim()
  .min(2, "Enter at least 2 characters")
  .max(NAME_MAX, "Maximum 100 characters allowed");

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .max(255, "Email must be at most 255 characters")
  .email("Enter a valid email address (e.g. name@domain.com)");

export const newPasswordField = z
  .string()
  .min(PASSWORD_MIN, "Too short (min 8)")
  .max(PASSWORD_MAX, "Too long (max 72)")
  .refine((value) => utf8Bytes(value) <= PASSWORD_MAX, "Too long (max 72 bytes)");

export const registerSchema = z.object({
  name: nameField,
  email: emailField,
  password: newPasswordField,
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Please enter your password"),
});

export type RegisterValues = z.infer<typeof registerSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
