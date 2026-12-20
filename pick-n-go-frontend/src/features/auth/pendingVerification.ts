/**
 * Remembers which email is waiting for OTP verification, so the verify screen
 * still works after a page reload. Only the email address and the time the
 * last code was sent are stored (sessionStorage, cleared when the tab closes).
 */
const STORAGE_KEY = "pickngo.pendingVerification";

export interface PendingVerification {
  email: string;
  /** Epoch ms when the last OTP email was sent, or null if none was sent. */
  codeSentAt: number | null;
}

export const savePendingVerification = (pending: PendingVerification): void => {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
};

export const readPendingVerification = (): PendingVerification | null => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingVerification>;
    if (typeof parsed.email !== "string" || !parsed.email) return null;
    return {
      email: parsed.email,
      codeSentAt: typeof parsed.codeSentAt === "number" ? parsed.codeSentAt : null,
    };
  } catch {
    return null;
  }
};

export const clearPendingVerification = (): void => {
  sessionStorage.removeItem(STORAGE_KEY);
};
