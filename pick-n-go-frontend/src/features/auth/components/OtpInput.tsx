import { useImperativeHandle, useRef, type ClipboardEvent, type KeyboardEvent, type Ref } from "react";
import { cn } from "../../../lib/cn";

export const OTP_LENGTH = 6;

export interface OtpInputHandle {
  focusFirstEmpty: () => void;
}

interface OtpInputProps {
  value: string[];
  onChange: (digits: string[]) => void;
  invalid?: boolean;
  /** Plays the gentle shake animation (set briefly by the parent). */
  shake?: boolean;
  disabled?: boolean;
  ref?: Ref<OtpInputHandle>;
}

/** Six single-digit boxes with auto-advance, backspace, arrow keys and paste support. */
export const OtpInput = ({ value, onChange, invalid = false, shake = false, disabled = false, ref }: OtpInputProps) => {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const focusAt = (index: number) => {
    const target = inputs.current[Math.max(0, Math.min(index, OTP_LENGTH - 1))];
    target?.focus();
    target?.select();
  };

  useImperativeHandle(ref, () => ({
    focusFirstEmpty: () => {
      const firstEmpty = value.findIndex((digit) => !digit);
      focusAt(firstEmpty === -1 ? OTP_LENGTH - 1 : firstEmpty);
    },
  }));

  /** Writes several digits starting at `start` (paste or SMS/email autofill). */
  const fillFrom = (start: number, digits: string) => {
    const next = [...value];
    for (let i = 0; i < digits.length && start + i < OTP_LENGTH; i += 1) {
      next[start + i] = digits[i];
    }
    onChange(next);
    focusAt(Math.min(start + digits.length, OTP_LENGTH - 1));
  };

  const handleChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (digits.length > 1) {
      // Autofill can drop the whole code into one box.
      fillFrom(digits.length >= OTP_LENGTH ? 0 : index, digits.slice(0, OTP_LENGTH));
      return;
    }
    const next = [...value];
    next[index] = digits;
    onChange(next);
    if (digits && index < OTP_LENGTH - 1) focusAt(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !value[index] && index > 0) {
      event.preventDefault();
      const next = [...value];
      next[index - 1] = "";
      onChange(next);
      focusAt(index - 1);
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? "");
    onChange(next);
    focusAt(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  return (
    <div className={cn("grid grid-cols-6 gap-2.5 sm:gap-3", shake && "animate-shake")}>
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={index === 0 ? OTP_LENGTH : 1}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={digit}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
          className={cn(
            "h-14 w-full rounded-md border text-center font-mono text-headline-md text-light-on-surface tabular-nums transition-colors duration-state-change ease-state-change focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/20 disabled:opacity-60",
            invalid
              ? "border-light-error bg-light-surface-container-lowest"
              : digit
                ? "border-light-primary bg-light-surface-container-low"
                : "border-light-outline-variant bg-light-surface-container-lowest"
          )}
        />
      ))}
    </div>
  );
};
