import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { Link } from "react-router";
import { toApiError } from "../../../api/client";
import { Alert } from "../../../components/ui/Alert";
import { PrimaryButton, SecondaryButton } from "../../../components/ui/Button";
import { Icon } from "../../../components/ui/Icon";
import { PasswordToggle, TextField } from "../../../components/ui/TextField";
import { useShake } from "../../../lib/useShake";
import { useAuth } from "../../auth/context/authContext";
import { applyServerFieldErrors } from "../../auth/formHelpers";
import { adminAuthApi } from "../api/adminAuth.api";
import { AdminBrand } from "../components/AdminBrand";
import { adminLoginSchema, type AdminLoginValues } from "../schemas/adminAuth.schemas";

const FIELDS = ["email", "password"] as const;
type Field = (typeof FIELDS)[number];

const HIGHLIGHTS = [
  { label: "Sales", icon: "receipt_long", title: "Orders", note: "Track and resolve" },
  { label: "Sellers", icon: "verified", title: "Vendors", note: "Review and approve" },
];

const YEAR = new Date().getFullYear();

export const AdminLoginPage = () => {
  const { signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const signInTimer = useRef<number | undefined>(undefined);
  const { shaking, shake } = useShake<Field>();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "", rememberMe: true },
  });

  useEffect(() => () => window.clearTimeout(signInTimer.current), []);

  const onValid = async (values: AdminLoginValues) => {
    setFormError(null);
    try {
      const { user } = await adminAuthApi.login(values);
      setSignedIn(true);
      // Let "Signed In" show briefly; the guest guard then opens the console.
      signInTimer.current = window.setTimeout(() => signIn(user), 700);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === 400 && applyServerFieldErrors(apiError.errors, FIELDS, setError)) {
        return;
      }
      setFormError(apiError.message);
      if (apiError.status === 401) shake("password");
    }
  };

  const onInvalid = (fieldErrors: FieldErrors<AdminLoginValues>) => {
    const first = FIELDS.find((field) => fieldErrors[field]);
    if (first) shake(first);
  };

  return (
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-12">
      {/* Left: dark brand panel */}
      <aside className="flex flex-col justify-between gap-gutter-xl border-b border-admin-sidebar-border bg-admin-sidebar p-gutter-lg text-admin-sidebar-text sm:p-gutter-xl lg:col-span-6 lg:border-r lg:border-b-0 lg:p-section xl:col-span-7">
        <div className="flex items-center justify-between gap-gutter-sm">
          <AdminBrand />
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-admin-sidebar-border bg-admin-sidebar-surface px-3 py-1 font-label text-label-sm text-admin-sidebar-text">
            <Icon name="lock" filled className="text-[14px]" />
            <span>Admins only</span>
          </span>
        </div>

        <div className="flex max-w-xl flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-md">
            <h1 className="text-balance font-display text-display-lg-mobile text-admin-sidebar-text sm:text-display-lg">
              Command marketplace operations with precision.
            </h1>
            <p className="text-pretty font-body text-body-lg text-admin-sidebar-muted">
              Manage orders, vendors, the product catalogue, and payouts from one unified console.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            {HIGHLIGHTS.map(({ label, icon, title, note }) => (
              <div
                key={title}
                className="flex flex-col gap-2 rounded-lg border border-admin-sidebar-border bg-admin-sidebar-surface p-gutter-md"
              >
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-admin-sidebar-muted">{label}</span>
                  <Icon name={icon} className="text-[16px] text-admin-sidebar-muted" />
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-headline text-headline-md text-admin-sidebar-text">{title}</span>
                  <span className="font-label text-label-sm text-admin-sidebar-muted">{note}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-admin-sidebar-border pt-gutter-md font-label text-label-sm text-admin-sidebar-muted">
          Protected by role-based access control
        </div>
      </aside>

      {/* Right: sign-in form */}
      <main className="flex flex-col justify-between gap-gutter-xl bg-light-surface-container-lowest p-gutter-lg sm:p-gutter-xl lg:col-span-6 lg:p-section xl:col-span-5">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-sm font-label text-label-md text-light-on-surface-variant transition-colors duration-state-change hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <Icon name="arrow_back" className="text-[16px]" />
            <span>Customer Storefront</span>
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-col gap-gutter-lg">
          <header className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-lg text-light-on-surface">Admin Sign In</h2>
            <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
              Enter your administrator username and password to access the Pick-n-go operations console.
            </p>
          </header>

          {formError && !signedIn && <Alert tone="error">{formError}</Alert>}

          <form
            noValidate
            onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)}
            className="flex flex-col gap-gutter-md"
          >
            <TextField
              label="Admin username"
              icon="person"
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="Enter your admin email"
              className="py-3"
              status={errors.email ? "error" : "neutral"}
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
              className="py-3"
              status={errors.password ? "error" : "neutral"}
              feedback={errors.password?.message}
              feedbackOnlyOnError
              shake={shaking === "password"}
              blockAutofill
              trailing={<PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
              {...register("password")}
            />

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary"
                  {...register("rememberMe")}
                />
                <span className="font-label text-label-sm text-light-on-surface-variant">Keep me signed in</span>
              </label>
              {/* Does nothing yet: there is no password reset. */}
              <button
                type="button"
                className="cursor-pointer rounded-sm font-label text-label-sm text-light-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                Forgot password?
              </button>
            </div>

            <PrimaryButton
              className="mt-gutter-xs"
              leadingIcon={signedIn ? "check_circle" : "login"}
              loading={isSubmitting}
              loadingText="Signing in…"
              disabled={signedIn}
            >
              {signedIn ? "Signed In" : "Sign In"}
            </PrimaryButton>

            <div className="relative flex items-center py-1">
              <div className="grow border-t border-light-outline-variant" />
              <span className="px-3 font-label text-label-sm text-light-on-surface-variant">or</span>
              <div className="grow border-t border-light-outline-variant" />
            </div>

            {/* Does nothing yet: security keys are not supported. */}
            <SecondaryButton leading={<Icon name="key" className="text-[16px]" />} className="w-full py-3 text-label-md">
              Sign in with Hardware Security Key
            </SecondaryButton>
          </form>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-light-outline-variant pt-gutter-md font-label text-label-sm text-light-on-surface-variant">
          <span>© {YEAR} Pick-n-go Ops</span>
          <span>Need help? Contact your administrator</span>
        </footer>
      </main>
    </div>
  );
};
