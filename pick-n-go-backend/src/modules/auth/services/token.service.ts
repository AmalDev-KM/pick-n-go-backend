import { randomUUID } from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { jwtConfig } from "../../../config/jwt.js";
import { redisClient } from "../../../config/redis.js";
import { AppError } from "../../../utils/AppError.js";

export interface AuthTokens {
  tokenType: "Bearer";
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

/** The logged-in user, as read from a verified access token. */
export interface AuthUser {
  id: number;
  userType: string;
}

const refreshKey = (userId: number, tokenId: string) => `refresh_token:${userId}:${tokenId}`;

const expiryOf = (token: string): Date => {
  const { exp } = jwt.decode(token) as JwtPayload;
  return new Date((exp as number) * 1000);
};

/**
 * Creates an access + refresh token pair. The refresh token's id is stored
 * in Redis (expiring with the token) so it can be revoked or rotated.
 * `persistent` is kept in the refresh token, so refreshing sets the same kind of cookies.
 */
export const issueTokenPair = async (
  user: { id: number; userType: { name: string } },
  persistent = true
): Promise<AuthTokens> => {
  const subject = String(user.id);

  const accessToken = jwt.sign({ type: "access", userType: user.userType.name }, jwtConfig.accessSecret, {
    algorithm: jwtConfig.algorithm,
    expiresIn: jwtConfig.accessExpiresIn,
    subject,
  });

  const tokenId = randomUUID();
  const refreshToken = jwt.sign({ type: "refresh", persistent }, jwtConfig.refreshSecret, {
    algorithm: jwtConfig.algorithm,
    expiresIn: jwtConfig.refreshExpiresIn,
    subject,
    jwtid: tokenId,
  });

  const accessTokenExpiresAt = expiryOf(accessToken);
  const refreshTokenExpiresAt = expiryOf(refreshToken);

  await redisClient.set(refreshKey(user.id, tokenId), "1", {
    EXAT: Math.floor(refreshTokenExpiresAt.getTime() / 1000),
  });

  return {
    tokenType: "Bearer",
    accessToken,
    accessTokenExpiresAt,
    refreshToken,
    refreshTokenExpiresAt,
  };
};

/** Verifies an access token. Throws 401 if it is missing, expired or invalid. */
export const verifyAccessToken = (token: string): AuthUser => {
  try {
    const payload = jwt.verify(token, jwtConfig.accessSecret, {
      algorithms: [jwtConfig.algorithm],
    }) as JwtPayload;

    if (payload.type !== "access" || !payload.sub || typeof payload.userType !== "string") {
      throw new AppError(401, "Invalid access token");
    }
    return { id: Number(payload.sub), userType: payload.userType };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, "Access token expired");
    }
    throw new AppError(401, "Invalid access token");
  }
};

/** Verifies a refresh token's signature and expiry (not whether it was revoked). */
export const verifyRefreshToken = (
  token: string
): { userId: number; tokenId: string; persistent: boolean } => {
  try {
    const payload = jwt.verify(token, jwtConfig.refreshSecret, {
      algorithms: [jwtConfig.algorithm],
    }) as JwtPayload;

    if (payload.type !== "refresh" || !payload.sub || !payload.jti) {
      throw new Error("Not a refresh token");
    }
    return {
      userId: Number(payload.sub),
      tokenId: payload.jti,
      persistent: payload.persistent !== false,
    };
  } catch {
    throw new AppError(401, "Invalid or expired refresh token. Please log in again");
  }
};

/**
 * Revokes one refresh token. Returns false if it was already used or revoked.
 * Uses a single DEL so two simultaneous refreshes can't both succeed.
 */
export const consumeRefreshToken = async (userId: number, tokenId: string): Promise<boolean> =>
  (await redisClient.del(refreshKey(userId, tokenId))) === 1;

/** Revokes every refresh token of a user (logs out all their sessions). */
export const revokeAllRefreshTokens = async (userId: number): Promise<void> => {
  for await (const keys of redisClient.scanIterator({
    MATCH: `refresh_token:${userId}:*`,
    COUNT: 100,
  })) {
    if (keys.length > 0) await redisClient.del(keys);
  }
};
