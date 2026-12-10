import type { SignOptions } from "jsonwebtoken";
import { z } from "zod";

/**
 * Accepts jsonwebtoken / ms durations such as "30m", "2h", "1d", "7d",
 * or a plain number of seconds such as "7200".
 */
const duration = z
  .string()
  .trim()
  .regex(/^\d+(\.\d+)?\s*(ms|s|m|h|d|w|y)?$/i, "must look like 30m, 2h, 1d or a number of seconds")
  .transform((value) =>
    // A plain number string would be read as milliseconds by jsonwebtoken,
    // so convert it to a number (seconds) instead.
    /^\d+$/.test(value) ? Number(value) : (value as SignOptions["expiresIn"])
  );

const jwtEnvSchema = z.object({
  JWT_ACCESS_SECRET: z.string().min(32, "must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "must be at least 32 characters"),
  JWT_ACCESS_EXPIRES_IN: duration.default("2h"),
  JWT_REFRESH_EXPIRES_IN: duration.default("1d"),
});

const parsed = jwtEnvSchema.safeParse(process.env);
if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `${issue.path.join(".")} ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid JWT settings in .env: ${problems}`);
}

if (parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET) {
  throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
}

export const jwtConfig = {
  accessSecret: parsed.data.JWT_ACCESS_SECRET,
  refreshSecret: parsed.data.JWT_REFRESH_SECRET,
  accessExpiresIn: parsed.data.JWT_ACCESS_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  refreshExpiresIn: parsed.data.JWT_REFRESH_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  algorithm: "HS256" as const,
};

export const isProduction = process.env.NODE_ENV === "production";
