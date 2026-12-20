import { api, unwrap, type ApiResponse } from "../../../api/client";
import type { User } from "../../auth/api/auth.api";

export interface AdminLoginInput {
  email: string;
  password: string;
  /** false: the session ends when the browser closes. */
  rememberMe: boolean;
}

export const adminAuthApi = {
  /** Sets the admin cookies; the tokens in the body are not stored by the web app. */
  login: (input: AdminLoginInput) =>
    api.post<ApiResponse<{ user: User }>>("/api/admin/auth/login", input).then(unwrap),

  logout: () => api.post<ApiResponse<null>>("/api/admin/auth/logout"),

  me: () => api.get<ApiResponse<{ user: User }>>("/api/admin/auth/me").then(unwrap),
};
