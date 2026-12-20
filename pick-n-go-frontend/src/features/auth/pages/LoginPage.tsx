import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import { toApiError } from "../../../api/client";
import { Alert } from "../../../components/ui/Alert";
import { PlaceholderLink, PrimaryButton, textLinkClass } from "../../../components/ui/Button";
import { OrDivider, SocialSignIn } from "../../../components/ui/SocialSignIn";
import { PasswordToggle, TextField } from "../../../components/ui/TextField";
import { AuthLayout } from "../../../layouts/AuthLayout";
import { useShake } from "../../../lib/useShake";
import { authApi } from "../api/auth.api";
import { useAuth } from "../context/authContext";
import { applyServerFieldErrors, getFieldStatus } from "../formHelpers";
import { savePendingVerification } from "../pendingVerification";
import { loginSchema, type LoginValues } from "../schemas/auth.schemas";
import type { VerifyEmailState } from "./VerifyEmailPage";

/** Router state passed to /login. */
export interface LoginState {
  /** Pre-fill the email field (only used by "Sign in instead" on the register page). */
  email?: string;
  /** Show the "email verified" banner. */
  verified?: boolean;
  /** Where to go after signing in (set by the protected-route guard). */
  from?: string;
}

const FIELDS = ["email", "password"] as const;
type Field = (typeof FIELDS)[number];

export const LoginPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const routeState = (location.state as LoginState | null) ?? {};

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const signInTimer = useRef<number | undefined>(undefined);
  const { shaking, shake } = useShake<Field>();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitted, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "all",
    defaultValues: { email: routeState.email ?? "", password: "" },
  });

  useEffect(() => () => window.clearTimeout(signInTimer.current), []);

  const [email, password] = useWatch({ control, name: FIELDS });
  const emailStatus = getFieldStatus(email, Boolean(errors.email), isSubmitted);
  const passwordStatus =
    password.length === 0 && !isSubmitted ? "neutral" : errors.password ? "error" : "valid";

  const onValid = async (values: LoginValues) => {
    setFormError(null);
    try {
      const { user } = await authApi.login(values);
      setSignedIn(true);
      // Let the success banner show briefly; the guest guard then redirects.
      signInTimer.current = window.setTimeout(() => signIn(user), 700);
    } catch (error) {
      const apiError = toApiError(error);

      if (apiError.status === 403) {
        // Email not verified yet: continue on the verify screen (a new code is sent there).
        savePendingVerification({ email: values.email, codeSentAt: null });
        navigate("/verify-email", {
          state: { email: values.email, reason: "unverified-login" } satisfies VerifyEmailState,
        });
        return;
      }
      if (apiError.status === 400 && applyServerFieldErrors(apiError.errors, FIELDS, setError)) {
        return;
      }
      setFormError(apiError.message);
      if (apiError.status === 401) shake("password");
    }
  };

  const onInvalid = (fieldErrors: FieldErrors<LoginValues>) => {
    const first = FIELDS.find((field) => fieldErrors[field]);
    if (first) shake(first);
  };

  return (
    <AuthLayout
      headerAction={{ prompt: "New to Pick-n-go?", label: "Register", to: "/register" }}
      showcase={{
        ariaLabel: "Pick-n-go returning shopper showcase",
        badgeIcon: "storefront",
        badgeText: "Multi-vendor marketplace",
        stat: "12,400+ sellers",
        title: "Welcome back to every aisle.",
        description:
          "Pick up right where you left off—track active deliveries, revisit saved wishlists, and check out across thousands of verified sellers.",
      }}
      cardAriaLabel="Customer sign in"
    >
      <header className="flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-md text-light-on-surface">Sign in to Pick-n-go</h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Access your orders, saved items, and personalized marketplace deals.
        </p>
      </header>

      {routeState.verified && !signedIn && (
        <Alert tone="success">Email verified! Sign in to start shopping on Pick-n-go.</Alert>
      )}

      <SocialSignIn />
      <OrDivider text="or sign in with email" />

      <form noValidate onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)} className="flex flex-col gap-gutter-md">
        <TextField
          label="Email address"
          icon="mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Enter your email"
          status={emailStatus}
          feedback={errors.email?.message}
          feedbackOnlyOnError
          shake={shaking === "email"}
          blockAutofill
          {...register("email")}
        />

        <TextField
          label="Password"
          icon="lock"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Enter your password"
          status={passwordStatus}
          feedback={errors.password?.message}
          feedbackOnlyOnError
          shake={shaking === "password"}
          blockAutofill
          labelAside={<PlaceholderLink className="text-label-sm">Forgot Password</PlaceholderLink>}
          trailing={<PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          {...register("password")}
        />

        <PrimaryButton
          className="mt-1"
          trailingIcon="arrow_forward"
          loading={isSubmitting}
          loadingText="Signing in…"
          disabled={signedIn}
        >
          Login
        </PrimaryButton>

        {signedIn && <Alert tone="success">Signed in! Loading your Pick-n-go storefront.</Alert>}
        {formError && !signedIn && <Alert tone="error">{formError}</Alert>}

        <div className="flex items-center justify-center gap-1.5 border-t border-light-outline-variant/50 pt-2">
          <span className="font-body text-body-md text-light-on-surface-variant">Don&apos;t have an account?</span>
          <Link to="/register" className={`${textLinkClass} text-label-md`}>
            Register
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
};
