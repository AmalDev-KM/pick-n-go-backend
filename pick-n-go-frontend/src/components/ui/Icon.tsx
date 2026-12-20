import { cn } from "../../lib/cn";

interface IconProps {
  /** Material Symbols Outlined ligature name, e.g. "mail". */
  name: string;
  /** Use the filled variant of the symbol. */
  filled?: boolean;
  className?: string;
}

/** Decorative Material Symbols icon (hidden from screen readers). */
export const Icon = ({ name, filled = false, className }: IconProps) => (
  <span aria-hidden="true" className={cn("ms-icon", filled && "icon-fill", className)}>
    {name}
  </span>
);
