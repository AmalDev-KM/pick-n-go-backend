import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { toApiError } from "../../../api/client";
import { Alert } from "../../../components/ui/Alert";
import { PlaceholderLink, PrimaryButton, textLinkClass } from "../../../components/ui/Button";
import { OrDivider, SocialSignIn } from "../../../components/ui/SocialSignIn";
import { StepProgress } from "../../../components/ui/StepProgress";
import { PasswordToggle, TextField } from "../../../components/ui/TextField";
import { AuthLayout } from "../../../layouts/AuthLayout";
import { cn } from "../../../lib/cn";
import { useShake } from "../../../lib/useShake";
import { authApi } from "../api/auth.api";
import { InterestChips } from "../components/InterestChips";
import { PasswordStrength } from "../components/PasswordStrength";
import { checkPassword, strengthLabel } from "../passwordRules";
import { applyServerFieldErrors, getFieldStatus } from "../formHelpers";
import { savePendingVerification } from "../pendingVerification";
import { NAME_MAX, registerSchema, type RegisterValues } from "../schemas/auth.schemas";
import type { VerifyEmailState } from "./VerifyEmailPage";

const FIELDS = ["name", "email", "password"] as const;
type Field = (typeof FIELDS)[number];

interface FormAlert {
  message: string;
  /** Offer a "Sign in" link (e.g. the email is already registered). */
  offerSignIn?: boolean;
}

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formAlert, setFormAlert] = useState<FormAlert | null>(null);
  const { shaking, shake } = useShake<Field>();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitted, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "all",
    defaultValues: { name: "", email: "", password: "" },
  });

  const [name, email, password] = useWatch({ control, name: FIELDS });

  const nameStatus = getFieldStatus(name, Boolean(errors.name), isSubmitted);
  const emailStatus = getFieldStatus(email, Boolean(errors.email), isSubmitted);
  const passwordStatus = password.length === 0 && !isSubmitted ? "neutral" : errors.password ? "error" : "valid";

  const checks = checkPassword(password);
  const readyCount = [nameStatus, emailStatus, passwordStatus].filter((s) => s === "valid").length;
  const percent = Math.round((readyCount / 3) * 100);

  const onValid = async (values: RegisterValues) => {
    setFormAlert(null);
    try {
      const result = await authApi.register(values);
      const codeSentAt = result.verificationEmailSent ? Date.now() : null;
      savePendingVerification({ email: result.user.email, codeSentAt });
      navigate("/verify-email", {
        state: {
          email: result.user.email,
          reason: result.verificationEmailSent ? "registered" : "registered-email-failed",
        } satisfies VerifyEmailState,
      });
    } catch (error) {
      const apiError = toApiError(error);

      if (apiError.status === 409) {
        setError("email", { type: "server", message: apiError.message }, { shouldFocus: true });
        setFormAlert({ message: apiError.message, offerSignIn: true });
        return;
      }
      if (apiError.status === 400 && applyServerFieldErrors(apiError.errors, FIELDS, setError)) {
        return;
      }
      setFormAlert({ message: apiError.message });
    }
  };

  const onInvalid = (fieldErrors: FieldErrors<RegisterValues>) => {
    const first = FIELDS.find((field) => fieldErrors[field]);
    if (first) shake(first);
  };

  const nameFeedback =
    nameStatus === "error" ? errors.name?.message : nameStatus === "valid" ? "Looks great!" : "Must be 2–100 characters";
  const emailFeedback =
    emailStatus === "error"
      ? errors.email?.message
      : emailStatus === "valid"
        ? "Valid email address"
        : "Order updates and receipts go here";

  const passwordAside =
    passwordStatus === "error" ? (
      <span className="font-label text-label-sm text-light-error">{errors.password?.message}</span>
    ) : passwordStatus === "valid" ? (
      <span className={cn("font-label text-label-sm", checks.score >= 3 ? "text-success" : "text-warning")}>
        {strengthLabel(checks.score)}
      </span>
    ) : (
      <span className="font-label text-label-sm text-light-on-surface-variant">8–72 characters</span>
    );

  return (
    <AuthLayout
      headerAction={{ prompt: "Already have an account?", label: "Sign in", to: "/login" }}
      showcase={{
        ariaLabel: "Pick-n-go marketplace showcase",
        badgeIcon: "storefront",
        badgeText: "Multi-vendor marketplace",
        stat: "12,400+ sellers",
        title: "Every category. One fast checkout.",
        description:
          "Compare verified sellers across electronics, fashion, home, and daily essentials with unified tracking and buyer protection.",
        extra: <InterestChips />,
        imageClassName: "h-48 sm:h-52",
      }}
      cardAriaLabel="Create customer account"
      cardJustify="between"
    >
      <div className="flex flex-col gap-gutter-md">
        <StepProgress label="Step 1 of 2 — Free customer account" status={`${percent}% ready`} percent={percent} />
        <header className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface">Create your Pick-n-go account</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Continue with a social account or fill in your details below.
          </p>
        </header>
      </div>

      <SocialSignIn />
      <OrDivider text="or register with email" />

      <form noValidate onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)} className="flex flex-col gap-gutter-md">
        <TextField
          label="Full name"
          icon="person"
          type="text"
          autoComplete="name"
          placeholder="e.g. Ananya Sharma"
          maxLength={NAME_MAX}
          status={nameStatus}
          feedback={nameFeedback}
          shake={shaking === "name"}
          labelAside={
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {name.trim().length}/{NAME_MAX}
            </span>
          }
          {...register("name")}
        />

        <TextField
          label="Email address"
          icon="mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          status={emailStatus}
          feedback={emailFeedback}
          shake={shaking === "email"}
          {...register("email")}
        />

        <TextField
          label="Password"
          icon="lock"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Create a strong password"
          maxLength={72}
          status={passwordStatus}
          shake={shaking === "password"}
          labelAside={passwordAside}
          trailing={<PasswordToggle visible={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          {...register("password")}
        >
          <PasswordStrength checks={checks} />
        </TextField>

        <PrimaryButton
          className="mt-1"
          trailingIcon="arrow_forward"
          loading={isSubmitting}
          loadingText="Creating your account…"
        >
          Create Pick-n-go account
        </PrimaryButton>

        {formAlert && (
          <Alert tone="error">
            {formAlert.message}
            {formAlert.offerSignIn && (
              <>
                {" "}
                <Link to="/login" state={{ email: email.trim().toLowerCase() }} className={textLinkClass}>
                  Sign in instead
                </Link>
              </>
            )}
          </Alert>
        )}

        <p className="text-pretty text-center font-label text-label-sm text-light-on-surface-variant">
          By creating an account, you agree to Pick-n-go&apos;s <PlaceholderLink>Terms of Service</PlaceholderLink> and{" "}
          <PlaceholderLink>Privacy Policy</PlaceholderLink>.
        </p>
      </form>
    </AuthLayout>
  );
};
