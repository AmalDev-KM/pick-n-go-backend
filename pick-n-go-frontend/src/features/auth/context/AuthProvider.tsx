import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { setOnSessionExpired } from "../../../api/client";
import { authApi, type User } from "../api/auth.api";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./authContext";

/**
 * Keeps track of the signed-in user. The session itself lives in httpOnly
 * cookies, so on start-up the app asks GET /api/auth/me who is signed in
 * (the axios interceptor refreshes an expired access token automatically).
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    let active = true;
    authApi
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
  }, []);

  useEffect(() => {
    setOnSessionExpired(() => {
      setUser(null);
      setStatus("guest");
    });
    return () => setOnSessionExpired(null);
  }, []);

  const signIn = useCallback((signedIn: User) => {
    setUser(signedIn);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setStatus("guest");
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, signIn, signOut }),
    [user, status, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
