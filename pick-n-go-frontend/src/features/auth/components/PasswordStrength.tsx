import { Icon } from "../../../components/ui/Icon";
import { cn } from "../../../lib/cn";
import type { PasswordChecks } from "../passwordRules";

const segmentColour = ["bg-light-error", "bg-warning", "bg-light-secondary-container", "bg-success"];

const RulePill = ({ passed, children }: { passed: boolean; children: string }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-label-sm transition-colors duration-state-change ease-state-change",
      passed
        ? "bg-success-container text-on-success-container"
        : "bg-light-surface-container-low text-light-on-surface-variant"
    )}
  >
    <Icon name={passed ? "check_circle" : "radio_button_unchecked"} filled={passed} className="text-[14px]" />
    <span>{children}</span>
  </span>
);

/** 4-segment strength bar and the live checklist pills. */
export const PasswordStrength = ({ checks, id }: { checks: PasswordChecks; id?: string }) => (
  <>
    <div className="grid grid-cols-4 gap-1.5 pt-1" aria-hidden="true">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className={cn(
            "h-1.5 rounded-full transition-colors duration-state-change ease-state-change",
            index < checks.score ? segmentColour[checks.score - 1] : "bg-light-surface-container-high"
          )}
        />
      ))}
    </div>
    <div id={id} className="flex flex-wrap items-center gap-gutter-xs pt-1">
      <RulePill passed={checks.length}>8–72 characters</RulePill>
      <RulePill passed={checks.letterAndNumber}>Letter &amp; number</RulePill>
      <RulePill passed={checks.symbol}>Symbol (recommended)</RulePill>
    </div>
  </>
);
