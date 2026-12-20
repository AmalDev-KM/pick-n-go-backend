import { PASSWORD_MAX, PASSWORD_MIN } from "./schemas/auth.schemas";

export interface PasswordChecks {
  length: boolean;
  letterAndNumber: boolean;
  symbol: boolean;
  /** 0–4 filled segments. */
  score: number;
}

/** Strength rules from the register design. Only `length` is enforced by the backend. */
export const checkPassword = (value: string): PasswordChecks => {
  const length = value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX;
  const letterAndNumber = /[a-zA-Z]/.test(value) && /[0-9]/.test(value);
  const symbol = /[^a-zA-Z0-9]/.test(value);

  let score = 0;
  if (value.length > 0) score += 1;
  if (length) score += 1;
  if (letterAndNumber) score += 1;
  if (symbol && value.length >= 10) score += 1;

  return { length, letterAndNumber, symbol, score };
};

export const strengthLabel = (score: number): string =>
  ["Weak", "Fair", "Good", "Strong"][Math.max(0, score - 1)];
