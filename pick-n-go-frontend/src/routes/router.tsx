import { createBrowserRouter, Navigate } from "react-router";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { RegisterPage } from "../features/auth/pages/RegisterPage";
import { VerifyEmailPage } from "../features/auth/pages/VerifyEmailPage";
import { HomePage } from "../pages/HomePage";
import { GuestRoute, ProtectedRoute } from "./guards";

export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    children: [{ path: "/", element: <HomePage /> }],
  },
  {
    element: <GuestRoute />,
    children: [
      { path: "/register", element: <RegisterPage /> },
      { path: "/verify-email", element: <VerifyEmailPage /> },
      { path: "/login", element: <LoginPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
