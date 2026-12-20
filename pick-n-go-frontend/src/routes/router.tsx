import { createBrowserRouter, Navigate } from "react-router";
import { AdminLoginPage } from "../features/adminAuth/pages/AdminLoginPage";
import { AdminDashboardPage } from "../features/adminDashboard/pages/AdminDashboardPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { RegisterPage } from "../features/auth/pages/RegisterPage";
import { VerifyEmailPage } from "../features/auth/pages/VerifyEmailPage";
import { AdminLayout } from "../layouts/AdminLayout";
import { HomePage } from "../pages/HomePage";
import { GuestRoute, ProtectedRoute } from "./guards";
import { AdminRoot, CustomerRoot } from "./roots";

export const router = createBrowserRouter([
  {
    path: "/admin",
    element: <AdminRoot />,
    children: [
      {
        element: <ProtectedRoute loginPath="/admin/login" />,
        children: [
          {
            element: <AdminLayout />,
            children: [{ index: true, element: <AdminDashboardPage /> }],
          },
        ],
      },
      {
        element: <GuestRoute homePath="/admin" />,
        children: [{ path: "login", element: <AdminLoginPage /> }],
      },
      { path: "*", element: <Navigate to="/admin" replace /> },
    ],
  },
  {
    element: <CustomerRoot />,
    children: [
      {
        element: <ProtectedRoute loginPath="/login" />,
        children: [{ path: "/", element: <HomePage /> }],
      },
      {
        element: <GuestRoute homePath="/" />,
        children: [
          { path: "/register", element: <RegisterPage /> },
          { path: "/verify-email", element: <VerifyEmailPage /> },
          { path: "/login", element: <LoginPage /> },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
