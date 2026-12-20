import { redisClient } from "../../../config/redis.js";
import { AppError } from "../../../utils/AppError.js";

export const MAX_FAILED_LOGINS = 5;
export const LOGIN_BLOCK_SECONDS = 15 * 60;

const attemptsKey = (email: string, ip: string) => `login_attempts:admin:${email}:${ip}`;

const blocked = (retryAfterSeconds: number) =>
  new AppError(
    429,
    `Too many failed attempts. Please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s)`,
    { body: { retryAfterSeconds } }
  );

/**
 * Runs a login attempt, blocking the email + IP address for 15 minutes after
 * 5 failures. Attempts are counted before the password is checked, so
 * simultaneous requests can't get extra guesses.
 */
export const withLoginThrottle = async <T>(
  email: string,
  ip: string,
  attemptLogin: () => Promise<T>
): Promise<T> => {
  const key = attemptsKey(email, ip);
  const [attempts] = await redisClient
    .multi()
    .incr(key)
    .expire(key, LOGIN_BLOCK_SECONDS, "NX")
    .execTyped();

  if (attempts > MAX_FAILED_LOGINS) {
    throw blocked(Math.max(await redisClient.ttl(key), 1));
  }

  try {
    const result = await attemptLogin();
    await redisClient.del(key);
    return result;
  } catch (error) {
    const wrongCredentials = error instanceof AppError && error.statusCode === 401;
    if (wrongCredentials && attempts === MAX_FAILED_LOGINS) {
      await redisClient.expire(key, LOGIN_BLOCK_SECONDS);
      throw blocked(LOGIN_BLOCK_SECONDS);
    }
    throw error;
  }
};
