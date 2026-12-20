import { cn } from "../../lib/cn";

/** Small circular loading indicator that inherits the current text colour. */
export const Spinner = ({ className }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      "inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent",
      className
    )}
  />
);
