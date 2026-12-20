import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { setOnSessionExpired, type SessionScope } from "../../../api/client";
import type { User } from "../api/auth.api";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./authContext";

interface AuthProviderProps {
  /** Which session to track: customer and admin logins are independent. */
  scope: SessionScope;
  api: {
    me: () => Promise<{ user: User }>;
    logout: () => Promise<unknown>;
  };
  children: ReactNode;
}

/**
 * Keeps track of the signed-in user. The session itself lives in httpOnly
 * cookies, so on start-up the app asks the API (`me`) who is signed in
 * (the axios interceptor refreshes an expired access token automatically).
 */
export const AuthProvider = ({ scope, api, children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    let active = true;
    api
      .me()
      .then(({ user: current }) => {
        if (!active) return;
        setUser(current);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus("guest");
      });
    return () => {
      active = false;
    };
  }, [api]);

  useEffect(() => {
    setOnSessionExpired(scope, () => {
      setUser(null);
      setStatus("guest");
    });
    return () => setOnSessionExpired(scope, null);
  }, [scope]);

  const signIn = useCallback((signedIn: User) => {
    setUser(signedIn);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setStatus("guest");
    }
  }, [api]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, signIn, signOut }),
    [user, status, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
