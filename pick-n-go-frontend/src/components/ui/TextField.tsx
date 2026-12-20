import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./Icon";

export type FieldStatus = "neutral" | "valid" | "error";

interface TextFieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  /** Material symbol shown inside the input on the left. */
  icon: string;
  status?: FieldStatus;
  /** Text under the input. Its colour follows `status`. */
  feedback?: ReactNode;
  /** Hide the feedback line unless the field is in error (login style). */
  feedbackOnlyOnError?: boolean;
  /** Content on the right of the label row (counter, link, strength label). */
  labelAside?: ReactNode;
  /** Replaces the status icon on the right of the input (e.g. show/hide password). */
  trailing?: ReactNode;
  /** Extra content between the input and the feedback line (e.g. strength meter). */
  children?: ReactNode;
  shake?: boolean;
  /**
   * Stop the browser's password manager from filling the field when the page
   * loads: the input stays read-only until the user focuses it. Saved logins are
   * still offered in the browser's dropdown once the user clicks into the field.
   */
  blockAutofill?: boolean;
}

const borderByStatus: Record<FieldStatus, string> = {
  neutral: "border-light-outline-variant",
  valid: "border-success",
  error: "border-light-error",
};

const feedbackColour: Record<FieldStatus, string> = {
  neutral: "text-light-on-surface-variant",
  valid: "text-success",
  error: "text-light-error",
};

/** Labelled input with a leading icon and live validation state, as in the Stitch designs. */
export const TextField = ({
  label,
  icon,
  status = "neutral",
  feedback,
  feedbackOnlyOnError = false,
  labelAside,
  trailing,
  children,
  shake = false,
  blockAutofill = false,
  className,
  readOnly,
  onFocus,
  ...inputProps
}: TextFieldProps) => {
  const id = useId();
  const [autofillLocked, setAutofillLocked] = useState(blockAutofill);
  const feedbackId = `${id}-feedback`;
  const showFeedback = feedback !== undefined && (!feedbackOnlyOnError || status === "error");

  return (
    <div className="flex w-full flex-col gap-gutter-xs">
      <div className="flex items-center justify-between gap-gutter-sm">
        <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
          {label}
        </label>
        {labelAside}
      </div>

      <div className="relative flex items-center">
        <Icon
          name={icon}
          className="pointer-events-none absolute left-3.5 text-[20px] text-light-on-surface-variant"
        />
        <input
          id={id}
          aria-invalid={status === "error" ? true : status === "valid" ? false : undefined}
          aria-describedby={showFeedback ? feedbackId : undefined}
          className={cn(
            "w-full rounded-md border bg-light-surface-container-lowest py-2.5 pl-11 font-body text-body-md text-light-on-surface transition-colors duration-state-change ease-state-change placeholder:text-light-outline focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/20",
            trailing ? "pr-12" : "pr-10",
            borderByStatus[status],
            shake && "animate-shake",
            className
          )}
          readOnly={readOnly || autofillLocked}
          onFocus={(event) => {
            if (autofillLocked) setAutofillLocked(false);
            onFocus?.(event);
          }}
          {...inputProps}
        />
        {trailing ??
          (status !== "neutral" && (
            <Icon
              key={status}
              name={status === "valid" ? "check_circle" : "error"}
              filled
              className={cn(
                "absolute right-3.5 animate-pop text-[20px]",
                status === "valid" ? "text-success" : "text-light-error"
              )}
            />
          ))}
      </div>

      {children}

      {showFeedback && (
        <div id={feedbackId} className="flex min-h-[20px] items-center gap-1.5">
          <span
            role={status === "error" ? "alert" : undefined}
            className={cn("font-label text-label-sm", feedbackColour[status])}
          >
            {feedback}
          </span>
        </div>
      )}
    </div>
  );
};

/** Show/hide button placed inside a password TextField. */
export const PasswordToggle = ({ visible, onToggle }: { visible: boolean; onToggle: () => void }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={visible ? "Hide password" : "Show password"}
    aria-pressed={visible}
    className="absolute right-1.5 inline-flex h-9 w-9 items-center justify-center rounded-sm text-light-on-surface-variant transition duration-state-change ease-state-change hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary active:scale-95"
  >
    <Icon name={visible ? "visibility_off" : "visibility"} className="text-[20px]" />
  </button>
);
