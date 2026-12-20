import { useState } from "react";
import { Icon } from "../../../components/ui/Icon";
import { cn } from "../../../lib/cn";

const INTERESTS = [
  { label: "Electronics", icon: "devices" },
  { label: "Fashion", icon: "checkroom" },
  { label: "Home & Living", icon: "chair" },
  { label: "Groceries", icon: "local_grocery_store" },
] as const;

/**
 * Category chips on the register showcase. Selecting them is visual only for
 * now (as in the design); the choice is not sent to the backend.
 */
export const InterestChips = () => {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const toggle = (label: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });

  return (
    <div className="flex flex-col gap-gutter-sm">
      <span className="font-label text-label-sm text-light-on-primary">
        Tap what you shop most to preview your feed:
      </span>
      <div className="flex flex-wrap gap-gutter-xs">
        {INTERESTS.map(({ label, icon }) => {
          const isOn = selected.has(label);
          return (
            <button
              key={label}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(label)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label text-label-md text-light-on-surface shadow-sm transition duration-state-change ease-state-change hover:-translate-y-0.5 active:scale-95",
                isOn
                  ? "bg-light-surface-container-high ring-2 ring-light-on-primary"
                  : "bg-light-surface-container-lowest"
              )}
            >
              <Icon name={icon} className="text-[16px] text-light-primary" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
