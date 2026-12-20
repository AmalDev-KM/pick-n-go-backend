import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

/** One field-level validation error, as returned by the backend. */
export interface FieldError {
  field: string;
  message: string;
}

/** The response envelope every backend endpoint returns. */
export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  body: T | null;
  errors: FieldError[] | null;
  timestamp: string;
  path: string;
}

/** A normalised error the UI can show without knowing about axios. */
export interface ApiError {
  /** HTTP status, or null when the server could not be reached. */
  status: number | null;
  message: string;
  errors: FieldError[];
  body: Record<string, unknown> | null;
}

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

/**
 * Shared axios instance. `withCredentials` makes the browser send and store the
 * httpOnly `accessToken` / `refreshToken` cookies set by the backend.
 */
export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 20_000,
});

// ---------------------------------------------------------------------------
// Silent token refresh
// ---------------------------------------------------------------------------

/** Requests that must never trigger a refresh-and-retry. */
const NO_REFRESH_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-otp",
  "/api/auth/refresh-token",
  "/api/auth/logout",
];

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshInFlight: Promise<void> | null = null;
let onSessionExpired: (() => void) | null = null;

/** Registers a callback run when the session cannot be refreshed. */
export const setOnSessionExpired = (callback: (() => void) | null): void => {
  onSessionExpired = callback;
};

/** Calls /refresh-token once, even if several requests fail with 401 at the same time. */
const refreshSession = (): Promise<void> => {
  refreshInFlight ??= axios
    .post(`${API_URL}/api/auth/refresh-token`, {}, { withCredentials: true })
    .then(() => undefined)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const url = original?.url ?? "";

    // The access cookie may be expired ("Access token expired") or already
    // dropped by the browser ("Authentication required"): both are a 401, and
    // in both cases a valid refresh cookie can still rescue the session.
    const canRefresh =
      error.response?.status === 401 &&
      original !== undefined &&
      !original._retry &&
      !NO_REFRESH_PATHS.some((path) => url.includes(path));

    if (!canRefresh) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      await refreshSession();
    } catch {
      onSessionExpired?.();
      return Promise.reject(error);
    }
    return api(original);
  }
);

// ---------------------------------------------------------------------------
// Error normalisation
// ---------------------------------------------------------------------------

const NETWORK_MESSAGE =
  "We couldn't reach Pick-n-go. Check your connection and try again.";
const SERVER_MESSAGE = "Something went wrong on our side. Please try again in a moment.";

export const toApiError = (error: unknown): ApiError => {
  if (axios.isAxiosError<ApiResponse>(error)) {
    if (!error.response) {
      return { status: null, message: NETWORK_MESSAGE, errors: [], body: null };
    }

    const { status, data } = error.response;
    const isEnvelope = typeof data === "object" && data !== null && "message" in data;
    const message =
      status >= 500 && status !== 502
        ? SERVER_MESSAGE
        : isEnvelope
          ? data.message
          : SERVER_MESSAGE;

    return {
      status,
      message,
      errors: isEnvelope ? (data.errors ?? []) : [],
      body: isEnvelope ? ((data.body as Record<string, unknown> | null) ?? null) : null,
    };
  }

  return { status: null, message: SERVER_MESSAGE, errors: [], body: null };
};
