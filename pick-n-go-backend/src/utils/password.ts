import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 10;

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, BCRYPT_ROUNDS);

// Compared against when the account doesn't exist, so login takes the same
// time whether or not it does.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);

export const verifyPassword = (password: string, passwordHash: string | undefined): Promise<boolean> =>
  bcrypt.compare(password, passwordHash ?? DUMMY_PASSWORD_HASH);
