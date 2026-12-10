import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { redisClient } from "../../../config/redis.js";

export const OTP_EXPIRY_SECONDS = 5 * 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export type OtpPurpose = "email_verification";

const otpKey = (purpose: OtpPurpose, userId: number) => `otp:${purpose}:${userId}`;
const cooldownKey = (purpose: OtpPurpose, userId: number) =>
  `otp:resend_cooldown:${purpose}:${userId}`;

const hashOtp = (otp: string) => createHash("sha256").update(otp).digest();

/** Generates a 6-digit OTP (leading zeros kept). */
export const generateOtp = (): string => randomInt(0, 1_000_000).toString().padStart(6, "0");

/**
 * Stores a hashed OTP with a 5 minute expiry, replacing any previous OTP
 * and resetting the attempt counter.
 */
export const storeOtp = async (purpose: OtpPurpose, userId: number, otp: string) => {
  const key = otpKey(purpose, userId);
  await redisClient
    .multi()
    .del(key)
    .hSet(key, { hash: hashOtp(otp).toString("hex"), attempts: "0" })
    .expire(key, OTP_EXPIRY_SECONDS)
    .exec();
};

export type OtpVerificationResult =
  | { status: "valid" }
  | { status: "expired" }
  | { status: "invalid"; remainingAttempts: number }
  | { status: "locked" };

export const verifyOtp = async (
  purpose: OtpPurpose,
  userId: number,
  otp: string
): Promise<OtpVerificationResult> => {
  const key = otpKey(purpose, userId);
  const stored = await redisClient.hGetAll(key);

  if (!stored.hash) {
    return { status: "expired" };
  }

  const matches = timingSafeEqual(Buffer.from(stored.hash, "hex"), hashOtp(otp));
  if (matches) {
    await redisClient.del(key);
    return { status: "valid" };
  }

  const attempts = await redisClient.hIncrBy(key, "attempts", 1);
  if (attempts >= OTP_MAX_ATTEMPTS) {
    await redisClient.del(key);
    return { status: "locked" };
  }
  return { status: "invalid", remainingAttempts: OTP_MAX_ATTEMPTS - attempts };
};

/** Seconds left before another OTP may be sent (0 = can send now). */
export const getResendCooldown = async (purpose: OtpPurpose, userId: number) => {
  const ttl = await redisClient.ttl(cooldownKey(purpose, userId));
  return ttl > 0 ? ttl : 0;
};

export const startResendCooldown = async (purpose: OtpPurpose, userId: number) => {
  await redisClient.set(cooldownKey(purpose, userId), "1", {
    EX: OTP_RESEND_COOLDOWN_SECONDS,
  });
};
