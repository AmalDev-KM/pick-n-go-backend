import { Icon } from "../../../components/ui/Icon";
import { cn } from "../../../lib/cn";

/** Bag mark and name shown on the dark admin surfaces. `compact` is the sidebar version. */
export const AdminBrand = ({ compact = false }: { compact?: boolean }) => (
  <div className={cn("flex items-center", compact ? "gap-2.5" : "gap-3")}>
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md bg-light-on-primary text-light-primary",
        compact ? "h-8 w-8" : "h-10 w-10"
      )}
    >
      <Icon name="shopping_bag" className="text-[20px]" />
    </span>
    <div className="flex flex-col">
      <span className={cn("font-headline leading-none text-admin-sidebar-text", compact ? "text-title-md" : "text-title-lg")}>
        Pick-n-go
      </span>
      <span
        className={cn("mt-0.5 text-admin-sidebar-muted", compact ? "font-mono text-mono-sm" : "font-label text-label-sm")}
      >
        {compact ? "ADMIN CONSOLE" : "Marketplace Admin"}
      </span>
    </div>
  </div>
);
