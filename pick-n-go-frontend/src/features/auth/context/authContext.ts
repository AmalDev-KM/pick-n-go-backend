import { createContext, useContext } from "react";
import type { User } from "../api/auth.api";

export type AuthStatus = "loading" | "authenticated" | "guest";

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  /** Store the user returned by a successful login. */
  signIn: (user: User) => void;
  /** Clear the session on the server and in the app. */
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
};
