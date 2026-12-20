import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { toApiError } from "../../../api/client";
import { Alert } from "../../../components/ui/Alert";
import { PrimaryButton, textLinkClass } from "../../../components/ui/Button";
import { Icon } from "../../../components/ui/Icon";
import { Spinner } from "../../../components/ui/Spinner";
import { StepProgress } from "../../../components/ui/StepProgress";
import { AuthLayout } from "../../../layouts/AuthLayout";
import { cn } from "../../../lib/cn";
import { useCountdown } from "../../../lib/useCountdown";
import { useShake } from "../../../lib/useShake";
import { authApi, OTP_RESEND_COOLDOWN_SECONDS } from "../api/auth.api";
import { OTP_LENGTH, OtpInput, type OtpInputHandle } from "../components/OtpInput";
import {
  clearPendingVerification,
  readPendingVerification,
  savePendingVerification,
} from "../pendingVerification";
import type { LoginState } from "./LoginPage";

/** Router state passed to /verify-email. */
export interface VerifyEmailState {
  email: string;
  /**
   * registered               – just registered, the OTP email was sent
   * registered-email-failed  – registered, but the OTP email could not be sent
   * unverified-login         – tried to log in before verifying; a new code is sent automatically
   */
  reason?: "registered" | "registered-email-failed" | "unverified-login";
}

interface Notice {
  tone: "success" | "error" | "warning" | "info";
  message: string;
  /** Show a "Go to register" link (the account no longer exists). */
  offerRegister?: boolean;
}

const emptyDigits = () => Array.from({ length: OTP_LENGTH }, () => "");
const formatSeconds = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;

export const VerifyEmailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as VerifyEmailState | null;
  const pending = readPendingVerification();
  const email = routeState?.email ?? pending?.email ?? null;
  const reason = routeState?.reason;

  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(() =>
    reason === "registered-email-failed"
      ? {
          tone: "warning",
          message: "Your account was created, but we couldn't send the verification email. Use Resend OTP to get a code.",
        }
      : null
  );
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownEndsAt, setCooldownEndsAt] = useState<number | null>(() =>
    pending?.email === email && pending?.codeSentAt ? pending.codeSentAt + OTP_RESEND_COOLDOWN_SECONDS * 1000 : null
  );
  const cooldown = useCountdown(cooldownEndsAt);
  const otpRef = useRef<OtpInputHandle>(null);
  const autoResendDone = useRef(false);
  const redirectTimer = useRef<number | undefined>(undefined);
  const { shaking, shake } = useShake<"otp">();

  const filled = digits.filter(Boolean).length;
  const percent = 50 + Math.round((filled / OTP_LENGTH) * 50);

  /** Login opens with empty fields; only the "email verified" banner is passed on. */
  const goToLogin = () => {
    clearPendingVerification();
    navigate("/login", { replace: true, state: { verified: true } satisfies LoginState });
  };

  const resend = async (target: string, automatic = false) => {
    setResending(true);
    try {
      await authApi.resendOtp(target);
      const sentAt = Date.now();
      savePendingVerification({ email: target, codeSentAt: sentAt });
      setCooldownEndsAt(sentAt + OTP_RESEND_COOLDOWN_SECONDS * 1000);
      setDigits(emptyDigits());
      setCodeError(null);
      setNotice({
        tone: automatic ? "info" : "success",
        message: automatic
          ? "Your email isn't verified yet. We've sent a new 6-digit code to your inbox."
          : "A fresh 6-digit code was sent to your email.",
      });
      otpRef.current?.focusFirstEmpty();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === 409) {
        goToLogin();
        return;
      }
      if (apiError.status === 429 && typeof apiError.body?.retryAfterSeconds === "number") {
        setCooldownEndsAt(Date.now() + apiError.body.retryAfterSeconds * 1000);
        setNotice({
          tone: "info",
          message: automatic
            ? "Your email isn't verified yet. Enter the code we sent you recently."
            : apiError.message,
        });
        return;
      }
      setNotice({ tone: "error", message: apiError.message });
    } finally {
      setResending(false);
    }
  };

  // Keep the email in sessionStorage so a page reload stays on this screen.
  useEffect(() => {
    if (email && readPendingVerification()?.email !== email) {
      savePendingVerification({ email, codeSentAt: null });
    }
  }, [email]);

  // Coming from login with an unverified account: send a fresh code once,
  // then drop the reason from history so a reload doesn't send another.
  useEffect(() => {
    if (!email || reason !== "unverified-login" || autoResendDone.current) return;
    autoResendDone.current = true;
    navigate(".", { replace: true, state: { email } satisfies VerifyEmailState });
    void resend(email, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on arrival
  }, []);

  useEffect(() => () => window.clearTimeout(redirectTimer.current), []);

  if (!email) {
    return <Navigate to="/register" replace />;
  }

  const handleDigitsChange = (next: string[]) => {
    setDigits(next);
    if (codeError && next.every(Boolean)) setCodeError(null);
  };

  const failWith = (message: string, clear: boolean) => {
    setCodeError(message);
    shake("otp");
    if (clear) setDigits(emptyDigits());
    requestAnimationFrame(() => otpRef.current?.focusFirstEmpty());
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (verifying || verified) return;

    const code = digits.join("");
    if (code.length !== OTP_LENGTH) {
      failWith("Please enter all 6 digits from your email.", false);
      return;
    }

    setVerifying(true);
    setCodeError(null);
    setNotice(null);
    try {
      await authApi.verifyEmail(email, code);
      setVerified(true);
      redirectTimer.current = window.setTimeout(() => goToLogin(), 1500);
    } catch (error) {
      const apiError = toApiError(error);
      const remaining = apiError.body?.remainingAttempts;

      if (apiError.status === 409) {
        goToLogin();
      } else if (apiError.status === 400 && typeof remaining === "number") {
        failWith(
          remaining > 0
            ? `That code isn't right. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} left.`
            : "That code isn't right. Please request a new OTP.",
          true
        );
      } else if (apiError.status === 400 || apiError.status === 429) {
        failWith(apiError.message, true);
      } else if (apiError.status === 404) {
        clearPendingVerification();
        setNotice({ tone: "error", message: `${apiError.message}. Please register again.`, offerRegister: true });
      } else {
        setNotice({ tone: "error", message: apiError.message });
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthLayout
      headerAction={{
        prompt: "Need to change your email?",
        label: "Back to register",
        to: "/register",
        icon: "arrow_back",
        onClick: clearPendingVerification,
      }}
      showcase={{
        ariaLabel: "Pick-n-go account protection",
        badgeIcon: "verified_user",
        badgeText: "Protected checkout",
        stat: "100% secure",
        title: "Almost there. Confirm your inbox.",
        description:
          "Verifying your email keeps your Pick-n-go orders, saved addresses, and multi-vendor returns protected from day one.",
      }}
      cardAriaLabel="Verify your email address"
    >
      <StepProgress
        label="Step 2 of 2 — Email verification"
        status={`${filled}/${OTP_LENGTH} digits`}
        percent={verified ? 100 : percent}
      />

      <header className="flex flex-col items-start gap-gutter-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-light-surface-container text-light-primary">
          <Icon name="mark_email_read" filled className="text-[26px]" />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface">Enter verification code</h2>
          <p className="max-w-prose text-pretty font-body text-body-md text-light-on-surface-variant">
            Enter the 6-digit OTP sent to your registered email address{" "}
            <strong className="font-semibold text-light-on-surface">{email}</strong> to complete your registration.
          </p>
        </div>
      </header>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="mb-1 font-label text-label-md text-light-on-surface">6-digit verification code</legend>
          <OtpInput
            ref={otpRef}
            value={digits}
            onChange={handleDigitsChange}
            invalid={Boolean(codeError)}
            shake={shaking === "otp"}
            disabled={verifying || verified}
          />
          {codeError && (
            <span role="alert" className="pt-1 font-label text-label-sm text-light-error">
              {codeError}
            </span>
          )}
        </fieldset>

        <PrimaryButton loading={verifying} loadingText="Verifying…" disabled={verified}>
          Verify
        </PrimaryButton>

        {verified && <Alert tone="success">Email verified! Welcome to Pick-n-go. Taking you to sign in…</Alert>}

        {notice && !verified && (
          <Alert tone={notice.tone}>
            {notice.message}
            {notice.offerRegister && (
              <>
                {" "}
                <Link to="/register" className={textLinkClass}>
                  Go to register
                </Link>
              </>
            )}
          </Alert>
        )}

        <div className="flex items-center justify-between gap-gutter-sm border-t border-light-outline-variant/50 pt-3">
          <span className="font-body text-body-md text-light-on-surface-variant">Didn&apos;t receive the code?</span>
          {cooldown > 0 ? (
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" aria-live="polite">
              Resend in {formatSeconds(cooldown)}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void resend(email)}
              disabled={resending || verified}
              className={cn(
                textLinkClass,
                "inline-flex cursor-pointer items-center gap-1.5 text-label-md disabled:cursor-not-allowed disabled:opacity-60"
              )}
            >
              {resending && <Spinner className="size-3" />}
              Resend OTP
            </button>
          )}
        </div>
      </form>
    </AuthLayout>
  );
};
