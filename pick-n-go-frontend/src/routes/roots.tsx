import { useEffect } from "react";
import { Outlet } from "react-router";
import { adminAuthApi } from "../features/adminAuth/api/adminAuth.api";
import { authApi } from "../features/auth/api/auth.api";
import { AuthProvider } from "../features/auth/context/AuthProvider";

/** Customer pages: uses the customer session. */
export const CustomerRoot = () => (
  <AuthProvider key="customer" scope="customer" api={authApi}>
    <Outlet />
  </AuthProvider>
);

/** Admin pages: uses the separate admin session and the black and white theme. */
export const AdminRoot = () => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Pick-n-go Admin";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    // "theme-admin" switches the colours of the whole page (see index.css).
    <div className="theme-admin">
      <AuthProvider key="admin" scope="admin" api={adminAuthApi}>
        <Outlet />
      </AuthProvider>
    </div>
  );
};
