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

/** The payload of a successful response. */
export const unwrap = <T>(response: { data: ApiResponse<T> }): T => response.data.body as T;

/** A normalised error the UI can show without knowing about axios. */
export interface ApiError {
  /** HTTP status, or null when the server could not be reached. */
  status: number | null;
  message: string;
  errors: FieldError[];
  body: Record<string, unknown> | null;
}

// Without a trailing slash, so "/" means "the same address as the web app" (the live site).
const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/+$/, "");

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

/** Customers and admins have separate sessions (different cookies and endpoints). */
export type SessionScope = "customer" | "admin";

/** Requests that must never trigger a refresh-and-retry. */
const NO_REFRESH_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-otp",
  "/api/auth/refresh-token",
  "/api/auth/logout",
  "/api/admin/auth/login",
  "/api/admin/auth/refresh-token",
  "/api/admin/auth/logout",
];

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

interface Session {
  refreshPath: string;
  refreshInFlight: Promise<void> | null;
  onExpired: (() => void) | null;
}

const sessions: Record<SessionScope, Session> = {
  customer: { refreshPath: "/api/auth/refresh-token", refreshInFlight: null, onExpired: null },
  admin: { refreshPath: "/api/admin/auth/refresh-token", refreshInFlight: null, onExpired: null },
};

/** Registers a callback run when the session cannot be refreshed. */
export const setOnSessionExpired = (scope: SessionScope, callback: (() => void) | null): void => {
  sessions[scope].onExpired = callback;
};

/** Calls refresh-token once, even if several requests fail with 401 at the same time. */
const refreshSession = (session: Session): Promise<void> => {
  session.refreshInFlight ??= axios
    .post(`${API_URL}${session.refreshPath}`, {}, { withCredentials: true })
    .then(() => undefined)
    .finally(() => {
      session.refreshInFlight = null;
    });
  return session.refreshInFlight;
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
    const session = sessions[url.startsWith("/api/admin/") ? "admin" : "customer"];
    try {
      await refreshSession(session);
    } catch {
      session.onExpired?.();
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
