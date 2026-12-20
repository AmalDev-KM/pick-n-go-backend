import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Icon } from "./Icon";

type AlertTone = "success" | "error" | "warning" | "info";

const toneStyles: Record<AlertTone, { box: string; icon: string }> = {
  success: { box: "bg-success-container text-on-success-container", icon: "verified" },
  error: { box: "bg-light-error-container text-light-on-error-container", icon: "error" },
  warning: { box: "bg-warning-container text-on-warning-container", icon: "warning" },
  info: { box: "bg-light-surface-container-low text-light-on-surface", icon: "info" },
};

interface AlertProps {
  tone: AlertTone;
  children: ReactNode;
  className?: string;
}

/** Status banner in the style of the design's success banner. */
export const Alert = ({ tone, children, className }: AlertProps) => {
  const style = toneStyles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex animate-pop items-start gap-gutter-sm rounded-md p-3", style.box, className)}
    >
      <Icon name={style.icon} filled className="mt-px shrink-0 text-[20px]" />
      <div className="font-label text-label-md">{children}</div>
    </div>
  );
};
