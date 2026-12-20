import { z } from "zod";
import { adminLoginSchema } from "../modules/adminAuth/validators/adminAuth.validator.js";
import {
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resendOtpSchema,
  verifyEmailSchema,
} from "../modules/auth/validators/auth.validator.js";

/** Request body schemas are generated from the Zod validators. */
const fromZod = (schema: z.ZodType) => {
  const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(schema, {
    io: "input",
    unrepresentable: "any",
  });
  return jsonSchema;
};

/** Builds a response in the standard envelope. */
const envelope = (description: string, example: {
  statusCode: number;
  message: string;
  body?: unknown;
  errors?: { field: string; message: string }[] | null;
  path: string;
}) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ApiResponse" },
      example: {
        success: example.statusCode < 400,
        statusCode: example.statusCode,
        message: example.message,
        body: example.body ?? null,
        errors: example.errors ?? null,
        timestamp: "2026-12-09T10:15:30.123Z",
        path: example.path,
      },
    },
  },
});

const exampleUser = (verified: boolean) => ({
  id: 1,
  name: "Jane Doe",
  email: "jane@example.com",
  userType: { id: 1, name: "customer" },
  isEmailVerified: verified,
  emailVerifiedAt: verified ? "2026-12-09T10:17:02.000Z" : null,
  createdAt: "2026-12-09T10:15:30.000Z",
  updatedAt: verified ? "2026-12-09T10:17:02.000Z" : "2026-12-09T10:15:30.000Z",
});

const exampleAdmin = {
  ...exampleUser(true),
  id: 2,
  name: "Pick-n-go Admin",
  email: "admin@example.com",
  userType: { id: 3, name: "admin" },
};

const validationFailed = (path: string, field: string, message: string) =>
  envelope("Validation failed", {
    statusCode: 400,
    message: "Validation failed",
    errors: [{ field, message }],
    path,
  });

const REGISTER = "/api/auth/register";
const VERIFY = "/api/auth/verify-email";
const RESEND = "/api/auth/resend-otp";
const LOGIN = "/api/auth/login";
const REFRESH = "/api/auth/refresh-token";
const LOGOUT = "/api/auth/logout";
const ME = "/api/auth/me";
const ADMIN_LOGIN = "/api/admin/auth/login";
const ADMIN_REFRESH = "/api/admin/auth/refresh-token";
const ADMIN_LOGOUT = "/api/admin/auth/logout";
const ADMIN_ME = "/api/admin/auth/me";

const exampleTokens = {
  tokenType: "Bearer",
  accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  accessTokenExpiresAt: "2026-12-09T12:17:02.000Z",
  refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  refreshTokenExpiresAt: "2026-12-10T10:17:02.000Z",
};

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Pick N Go API",
    version: "1.0.0",
    description:
      "Backend API for Pick N Go. Every response uses the same envelope: " +
      "`success`, `statusCode`, `message`, `body`, `errors`, `timestamp`, `path`.",
  },
  servers: [{ url: "http://localhost:3000", description: "Local development" }],
  tags: [
    {
      name: "Auth",
      description: "Registration, email verification, login, tokens and logout",
    },
    {
      name: "Admin Auth",
      description: "Login, tokens and logout for the admin console. Uses its own cookies",
    },
  ],
  paths: {
    [REGISTER]: {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        description:
          "Creates an unverified user and emails a 6-digit OTP (valid 5 minutes). " +
          "`userTypeId` defaults to customer when omitted. Registering as admin is not allowed.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: fromZod(registerSchema),
              example: {
                name: "Jane Doe",
                email: "jane@example.com",
                password: "StrongPass123",
                userTypeId: 1,
              },
            },
          },
        },
        responses: {
          201: envelope("User registered", {
            statusCode: 201,
            message:
              "User registered successfully. A verification OTP has been sent to your email",
            body: {
              user: exampleUser(false),
              verificationEmailSent: true,
              otpExpiresInSeconds: 300,
            },
            path: REGISTER,
          }),
          400: validationFailed(REGISTER, "email", "Email must be a valid email address"),
          403: envelope("Registration as admin is not allowed", {
            statusCode: 403,
            message: "Registration as 'admin' is not allowed",
            path: REGISTER,
          }),
          409: envelope("Email already registered", {
            statusCode: 409,
            message: "An account with this email already exists",
            path: REGISTER,
          }),
        },
      },
    },
    [VERIFY]: {
      post: {
        tags: ["Auth"],
        summary: "Verify email with OTP",
        description:
          "Verifies the 6-digit OTP sent by email. After 5 wrong attempts the OTP is " +
          "invalidated and a new one must be requested.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: fromZod(verifyEmailSchema),
              example: { email: "jane@example.com", otp: "482913" },
            },
          },
        },
        responses: {
          200: envelope("Email verified", {
            statusCode: 200,
            message: "Email verified successfully",
            body: { user: exampleUser(true) },
            path: VERIFY,
          }),
          400: envelope("Invalid input, wrong OTP or expired OTP", {
            statusCode: 400,
            message: "Invalid OTP",
            body: { remainingAttempts: 3 },
            path: VERIFY,
          }),
          404: envelope("User not found", {
            statusCode: 404,
            message: "No account found with this email",
            path: VERIFY,
          }),
          409: envelope("Already verified", {
            statusCode: 409,
            message: "Email is already verified",
            path: VERIFY,
          }),
          429: envelope("Too many wrong attempts", {
            statusCode: 429,
            message: "Too many failed attempts (5). Please request a new OTP",
            path: VERIFY,
          }),
        },
      },
    },
    [RESEND]: {
      post: {
        tags: ["Auth"],
        summary: "Resend verification OTP",
        description:
          "Sends a new OTP, replacing the previous one and resetting the attempt count. " +
          "Can be called once every 60 seconds.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: fromZod(resendOtpSchema),
              example: { email: "jane@example.com" },
            },
          },
        },
        responses: {
          200: envelope("OTP sent", {
            statusCode: 200,
            message: "A new verification OTP has been sent to your email",
            body: { otpExpiresInSeconds: 300 },
            path: RESEND,
          }),
          400: validationFailed(RESEND, "email", "Email must be a valid email address"),
          404: envelope("User not found", {
            statusCode: 404,
            message: "No account found with this email",
            path: RESEND,
          }),
          409: envelope("Already verified", {
            statusCode: 409,
            message: "Email is already verified",
            path: RESEND,
          }),
          429: envelope("Cooldown active", {
            statusCode: 429,
            message: "Please wait 42 seconds before requesting a new OTP",
            body: { retryAfterSeconds: 42 },
            path: RESEND,
          }),
          502: envelope("Email could not be sent", {
            statusCode: 502,
            message: "Could not send the verification email. Please try again later",
            path: RESEND,
          }),
        },
      },
    },
    [LOGIN]: {
      post: {
        tags: ["Auth"],
        summary: "Log in",
        description:
          "For customers and vendors. Checks email and password. The email must be verified first. " +
          "Admin accounts get a 401 here and must use `/api/admin/auth/login`.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: fromZod(loginSchema),
              example: { email: "jane@example.com", password: "StrongPass123" },
            },
          },
        },
        responses: {
          200: envelope("Login successful", {
            statusCode: 200,
            message: "Login successful",
            body: { user: exampleUser(true), tokens: exampleTokens },
            path: LOGIN,
          }),
          400: validationFailed(LOGIN, "password", "Password is required"),
          401: envelope("Wrong email or password", {
            statusCode: 401,
            message: "Invalid email or password",
            path: LOGIN,
          }),
          403: envelope("Email not verified", {
            statusCode: 403,
            message: "Email is not verified. Please verify your email before logging in",
            path: LOGIN,
          }),
        },
      },
    },
    [REFRESH]: {
      post: {
        tags: ["Auth"],
        summary: "Get a new token pair",
        description:
          "Exchanges a refresh token for a new access + refresh token pair and sets new cookies. " +
          "The refresh token is read from the `refreshToken` cookie, or from the body (mobile clients). " +
          "Each refresh token works **once**; reusing an old one logs out all of the user's sessions.",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: fromZod(refreshTokenSchema),
              example: { refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
            },
          },
        },
        responses: {
          200: envelope("Tokens refreshed", {
            statusCode: 200,
            message: "Token refreshed successfully",
            body: { tokens: exampleTokens },
            path: REFRESH,
          }),
          401: envelope("Missing, invalid, expired, already used or revoked refresh token", {
            statusCode: 401,
            message: "Refresh token has already been used or revoked. Please log in again",
            path: REFRESH,
          }),
          403: envelope("Email not verified", {
            statusCode: 403,
            message: "Email is not verified. Please verify your email before logging in",
            path: REFRESH,
          }),
        },
      },
    },
    [LOGOUT]: {
      post: {
        tags: ["Auth"],
        summary: "Log out",
        description:
          "Revokes the refresh token (cookie or body) and clears both auth cookies. Always succeeds.",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: fromZod(refreshTokenSchema),
              example: { refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
            },
          },
        },
        responses: {
          200: envelope("Logged out", {
            statusCode: 200,
            message: "Logged out successfully",
            path: LOGOUT,
          }),
        },
      },
    },
    [ME]: {
      get: {
        tags: ["Auth"],
        summary: "Get the logged-in user",
        description:
          "Protected. Send the access token as `Authorization: Bearer <token>` " +
          "(click **Authorize** above) or rely on the `accessToken` cookie set by login.",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          200: envelope("Current user", {
            statusCode: 200,
            message: "Current user fetched successfully",
            body: { user: exampleUser(true) },
            path: ME,
          }),
          401: envelope("Missing, invalid or expired access token", {
            statusCode: 401,
            message: "Access token expired",
            path: ME,
          }),
          404: envelope("User no longer exists", {
            statusCode: 404,
            message: "User not found",
            path: ME,
          }),
        },
      },
    },
    [ADMIN_LOGIN]: {
      post: {
        tags: ["Admin Auth"],
        summary: "Admin log in",
        description:
          "Only admin accounts can log in here. Sets the `adminAccessToken` and `adminRefreshToken` cookies. " +
          "With `rememberMe: false` they are dropped when the browser closes. " +
          "After 5 wrong attempts the email + IP address is blocked for 15 minutes.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: fromZod(adminLoginSchema),
              example: { email: "admin@example.com", password: "StrongPass123", rememberMe: true },
            },
          },
        },
        responses: {
          200: envelope("Login successful", {
            statusCode: 200,
            message: "Login successful",
            body: { user: exampleAdmin, tokens: exampleTokens },
            path: ADMIN_LOGIN,
          }),
          400: validationFailed(ADMIN_LOGIN, "password", "Password is required"),
          401: envelope("Wrong email or password, or not an admin account", {
            statusCode: 401,
            message: "Invalid email or password",
            path: ADMIN_LOGIN,
          }),
          429: envelope("Too many wrong attempts", {
            statusCode: 429,
            message: "Too many failed attempts. Please try again in 15 minute(s)",
            body: { retryAfterSeconds: 900 },
            path: ADMIN_LOGIN,
          }),
        },
      },
    },
    [ADMIN_REFRESH]: {
      post: {
        tags: ["Admin Auth"],
        summary: "Get a new admin token pair",
        description:
          "Same rules as `/api/auth/refresh-token`, but reads the `adminRefreshToken` cookie and only accepts admin tokens.",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: fromZod(refreshTokenSchema),
              example: { refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
            },
          },
        },
        responses: {
          200: envelope("Tokens refreshed", {
            statusCode: 200,
            message: "Token refreshed successfully",
            body: { tokens: exampleTokens },
            path: ADMIN_REFRESH,
          }),
          401: envelope("Missing, invalid, expired, already used or non-admin refresh token", {
            statusCode: 401,
            message: "Invalid or expired refresh token. Please log in again",
            path: ADMIN_REFRESH,
          }),
        },
      },
    },
    [ADMIN_LOGOUT]: {
      post: {
        tags: ["Admin Auth"],
        summary: "Admin log out",
        description: "Revokes the admin refresh token and clears both admin cookies. Always succeeds.",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: fromZod(refreshTokenSchema),
              example: { refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
            },
          },
        },
        responses: {
          200: envelope("Logged out", {
            statusCode: 200,
            message: "Logged out successfully",
            path: ADMIN_LOGOUT,
          }),
        },
      },
    },
    [ADMIN_ME]: {
      get: {
        tags: ["Admin Auth"],
        summary: "Get the logged-in admin",
        description: "Protected, admins only. Accepts a Bearer token or the `adminAccessToken` cookie.",
        security: [{ bearerAuth: [] }, { adminCookieAuth: [] }],
        responses: {
          200: envelope("Current admin", {
            statusCode: 200,
            message: "Current admin fetched successfully",
            body: { user: exampleAdmin },
            path: ADMIN_ME,
          }),
          401: envelope("Missing, invalid or expired access token", {
            statusCode: 401,
            message: "Access token expired",
            path: ADMIN_ME,
          }),
          403: envelope("Logged in, but not as an admin", {
            statusCode: 403,
            message: "Admin access required",
            path: ADMIN_ME,
          }),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Paste the accessToken from the login response (without 'Bearer ').",
      },
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "accessToken",
        description: "Set automatically by login.",
      },
      adminCookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "adminAccessToken",
        description: "Set automatically by admin login.",
      },
    },
    schemas: {
      ApiResponse: {
        type: "object",
        required: ["success", "statusCode", "message", "body", "errors", "timestamp", "path"],
        properties: {
          success: { type: "boolean", description: "true for 2xx/3xx, false for errors" },
          statusCode: { type: "integer", description: "HTTP status code" },
          message: { type: "string", description: "Human-readable result" },
          body: { description: "Response payload, or null" },
          errors: {
            type: ["array", "null"],
            description: "Field-level validation errors, or null",
            items: {
              type: "object",
              properties: {
                field: { type: "string" },
                message: { type: "string" },
              },
            },
          },
          timestamp: { type: "string", format: "date-time" },
          path: { type: "string", description: "Request path" },
        },
      },
    },
  },
};
