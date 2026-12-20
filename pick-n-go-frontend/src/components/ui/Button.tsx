import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./Icon";
import { Spinner } from "./Spinner";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2";

interface PrimaryButtonProps extends ComponentProps<"button"> {
  /** Material symbol shown before the label (e.g. "login"). */
  leadingIcon?: string;
  /** Material symbol shown after the label (e.g. "arrow_forward"). */
  trailingIcon?: string;
  loading?: boolean;
  loadingText?: string;
}

/** Full-width call-to-action in the primary colour, used on every auth form. */
export const PrimaryButton = ({
  children,
  leadingIcon,
  trailingIcon,
  loading = false,
  loadingText,
  disabled,
  className,
  type = "submit",
  ...props
}: PrimaryButtonProps) => (
  <button
    type={type}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={cn(
      "inline-flex w-full items-center justify-center gap-gutter-sm rounded-md bg-light-primary px-gutter-lg py-3.5 font-label text-label-lg text-light-on-primary shadow-sm transition duration-state-change ease-state-change hover:bg-light-primary-container active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 disabled:active:scale-100",
      focusRing,
      className
    )}
    {...props}
  >
    {loading ? (
      <>
        <Spinner />
        <span>{loadingText ?? children}</span>
      </>
    ) : (
      <>
        {leadingIcon && <Icon name={leadingIcon} className="text-[20px]" />}
        <span>{children}</span>
        {trailingIcon && <Icon name={trailingIcon} className="text-[20px]" />}
      </>
    )}
  </button>
);

interface SecondaryButtonProps extends ComponentProps<"button"> {
  leading?: ReactNode;
}

/** White outlined button (social sign-in and similar). */
export const SecondaryButton = ({
  children,
  leading,
  className,
  type = "button",
  ...props
}: SecondaryButtonProps) => (
  <button
    type={type}
    className={cn(
      "inline-flex items-center justify-center gap-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-label text-label-lg text-light-on-surface transition duration-state-change ease-state-change hover:border-light-primary hover:bg-light-surface-container-low active:scale-[0.98]",
      focusRing,
      className
    )}
    {...props}
  >
    {leading}
    <span>{children}</span>
  </button>
);

/** Underlined orange text link styling, shared by <Link> and link-like buttons. */
export const textLinkClass =
  "font-label text-light-primary underline underline-offset-2 hover:text-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm";

/**
 * Looks like a link but intentionally does nothing yet
 * (Forgot Password, Terms of Service, Privacy Policy).
 */
export const PlaceholderLink = ({ children, className }: { children: ReactNode; className?: string }) => (
  <button type="button" className={cn(textLinkClass, "cursor-pointer", className)}>
    {children}
  </button>
);
