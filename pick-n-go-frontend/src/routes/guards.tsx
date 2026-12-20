import { Navigate, Outlet, useLocation } from "react-router";
import { FullPageLoader } from "../components/ui/FullPageLoader";
import { useAuth } from "../features/auth/context/authContext";

interface FromState {
  from?: string;
}

/** Only for signed-in users; everyone else is sent to the login page. */
export const ProtectedRoute = ({ loginPath }: { loginPath: string }) => {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageLoader />;
  if (status === "guest") {
    return <Navigate to={loginPath} replace state={{ from: location.pathname } satisfies FromState} />;
  }
  return <Outlet />;
};

/** Register / verify / login: signed-in users are sent on to the app. */
export const GuestRoute = ({ homePath }: { homePath: string }) => {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageLoader />;
  if (status === "authenticated") {
    const from = (location.state as FromState | null)?.from;
    return <Navigate to={from ?? homePath} replace />;
  }
  return <Outlet />;
};
