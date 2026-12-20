import { prisma } from "../../../config/prisma.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { AppError } from "../../../utils/AppError.js";
import { hashPassword, verifyPassword } from "../../../utils/password.js";
import type {
  LoginInput,
  RegisterInput,
  ResendOtpInput,
  VerifyEmailInput,
} from "../validators/auth.validator.js";
import { EmailTemplateCode, sendTemplatedEmail } from "./email.service.js";
import {
  generateOtp,
  getResendCooldown,
  OTP_EXPIRY_SECONDS,
  OTP_MAX_ATTEMPTS,
  startResendCooldown,
  storeOtp,
  verifyOtp,
} from "./otp.service.js";
import {
  consumeRefreshToken,
  issueTokenPair,
  revokeAllRefreshTokens,
  verifyRefreshToken,
  type AuthTokens,
} from "./token.service.js";

const DEFAULT_USER_TYPE = "customer";
const SELF_REGISTRATION_BLOCKED_TYPES = ["admin"];

/** Which login is used: "admin" accepts only admins, "user" accepts everyone else. */
export type LoginScope = "user" | "admin";

const isAllowedIn = (scope: LoginScope, userTypeName: string): boolean =>
  (userTypeName === "admin") === (scope === "admin");

/** User fields that are safe to return to clients (never the password hash). */
const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  userType: { select: { id: true, name: true } },
  isEmailVerified: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

const findPublicUserByEmail = (email: string) =>
  prisma.user.findUnique({ where: { email }, select: publicUserSelect });

/** Generates an OTP, stores it in Redis and emails it to the user. */
const sendVerificationOtp = async (user: PublicUser): Promise<void> => {
  const otp = generateOtp();
  await storeOtp("email_verification", user.id, otp);
  await sendTemplatedEmail({
    to: user.email,
    templateCode: EmailTemplateCode.EMAIL_VERIFICATION_OTP,
    variables: {
      name: user.name,
      otp,
      expiryMinutes: OTP_EXPIRY_SECONDS / 60,
      email: user.email,
      year: new Date().getFullYear(),
    },
  });
  await startResendCooldown("email_verification", user.id);
};

export const registerUser = async (
  input: RegisterInput
): Promise<{ user: PublicUser; verificationEmailSent: boolean }> => {
  const userType =
    input.userTypeId !== undefined
      ? await prisma.userType.findUnique({ where: { id: input.userTypeId } })
      : await prisma.userType.findUnique({ where: { name: DEFAULT_USER_TYPE } });

  if (!userType) {
    throw new AppError(400, "Validation failed", {
      errors: [{ field: "userTypeId", message: "userTypeId does not exist" }],
    });
  }
  if (SELF_REGISTRATION_BLOCKED_TYPES.includes(userType.name)) {
    throw new AppError(403, `Registration as '${userType.name}' is not allowed`);
  }

  if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) {
    throw new AppError(409, "An account with this email already exists");
  }

  const passwordHash = await hashPassword(input.password);

  let user: PublicUser;
  try {
    user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        userTypeId: userType.id,
      },
      select: publicUserSelect,
    });
  } catch (error) {
    // Unique violation: another request registered the same email first
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "An account with this email already exists");
    }
    throw error;
  }

  let verificationEmailSent = true;
  try {
    await sendVerificationOtp(user);
  } catch (error) {
    verificationEmailSent = false;
    console.error(`Failed to send verification email to user ${user.id}:`, error);
  }

  return { user, verificationEmailSent };
};

export const verifyEmail = async (input: VerifyEmailInput): Promise<PublicUser> => {
  const user = await findPublicUserByEmail(input.email);
  if (!user) {
    throw new AppError(404, "No account found with this email");
  }
  if (user.isEmailVerified) {
    throw new AppError(409, "Email is already verified");
  }

  const result = await verifyOtp("email_verification", user.id, input.otp);

  switch (result.status) {
    case "valid":
      return prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true, emailVerifiedAt: new Date() },
        select: publicUserSelect,
      });
    case "expired":
      throw new AppError(400, "OTP has expired or was not found. Please request a new OTP");
    case "invalid":
      throw new AppError(400, "Invalid OTP", {
        body: { remainingAttempts: result.remainingAttempts },
      });
    case "locked":
      throw new AppError(
        429,
        `Too many failed attempts (${OTP_MAX_ATTEMPTS}). Please request a new OTP`
      );
  }
};

export const resendVerificationOtp = async (input: ResendOtpInput): Promise<void> => {
  const user = await findPublicUserByEmail(input.email);
  if (!user) {
    throw new AppError(404, "No account found with this email");
  }
  if (user.isEmailVerified) {
    throw new AppError(409, "Email is already verified");
  }

  const retryAfterSeconds = await getResendCooldown("email_verification", user.id);
  if (retryAfterSeconds > 0) {
    throw new AppError(
      429,
      `Please wait ${retryAfterSeconds} seconds before requesting a new OTP`,
      { body: { retryAfterSeconds } }
    );
  }

  try {
    await sendVerificationOtp(user);
  } catch (error) {
    console.error(`Failed to resend verification email to user ${user.id}:`, error);
    throw new AppError(502, "Could not send the verification email. Please try again later");
  }
};

export const loginUser = async (
  input: LoginInput,
  scope: LoginScope,
  persistent = true
): Promise<{ user: PublicUser; tokens: AuthTokens }> => {
  const record = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUserSelect, passwordHash: true },
  });

  const passwordMatches = await verifyPassword(input.password, record?.passwordHash);

  // A wrong role gets the same error, so it doesn't reveal that the account exists.
  if (!record || !passwordMatches || !isAllowedIn(scope, record.userType.name)) {
    throw new AppError(401, "Invalid email or password");
  }
  if (!record.isEmailVerified) {
    throw new AppError(403, "Email is not verified. Please verify your email before logging in");
  }

  const { passwordHash: _omit, ...user } = record;
  const tokens = await issueTokenPair(user, persistent);
  return { user, tokens };
};

/**
 * Exchanges a refresh token for a new token pair (rotation). Each refresh
 * token works once; reusing one revokes all of the user's sessions.
 */
export const refreshSession = async (
  refreshToken: string,
  scope: LoginScope
): Promise<{ tokens: AuthTokens; persistent: boolean }> => {
  const { userId, tokenId, persistent } = verifyRefreshToken(refreshToken);

  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  if (!user) {
    throw new AppError(401, "User no longer exists. Please log in again");
  }
  // Checked before the token is used up, so a token sent to the wrong login stays valid.
  if (!isAllowedIn(scope, user.userType.name)) {
    throw new AppError(401, "Invalid or expired refresh token. Please log in again");
  }

  const wasActive = await consumeRefreshToken(userId, tokenId);
  if (!wasActive) {
    // A validly signed token that was already used or revoked: it may have
    // been stolen, so log out every session of this user.
    await revokeAllRefreshTokens(userId);
    throw new AppError(401, "Refresh token has already been used or revoked. Please log in again");
  }

  if (!user.isEmailVerified) {
    throw new AppError(403, "Email is not verified. Please verify your email before logging in");
  }

  return { tokens: await issueTokenPair(user, persistent), persistent };
};

/** Revokes the given refresh token. Never fails, so logout always succeeds. */
export const logoutSession = async (refreshToken: string | undefined): Promise<void> => {
  if (!refreshToken) return;
  try {
    const { userId, tokenId } = verifyRefreshToken(refreshToken);
    await consumeRefreshToken(userId, tokenId);
  } catch {
    // Invalid or expired token: nothing to revoke.
  }
};

export const getCurrentUser = async (userId: number): Promise<PublicUser> => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  if (!user) {
    throw new AppError(404, "User not found");
  }
  return user;
};
