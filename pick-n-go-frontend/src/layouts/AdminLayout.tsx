import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { Icon } from "../components/ui/Icon";
import { Spinner } from "../components/ui/Spinner";
import { AdminBrand } from "../features/adminAuth/components/AdminBrand";
import { NAV_COUNTS } from "../features/adminDashboard/sampleData";
import { useAuth } from "../features/auth/context/authContext";
import { cn } from "../lib/cn";
import { formatNumber } from "../lib/format";

interface NavItem {
  label: string;
  icon: string;
  /** Left out while the page doesn't exist yet. */
  to?: string;
  count?: number;
  countStyle?: "plain" | "pill" | "alert";
}

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", icon: "dashboard", to: "/admin" },
  { label: "Orders", icon: "receipt_long", count: NAV_COUNTS.orders, countStyle: "pill" },
  { label: "Vendors", icon: "storefront", count: NAV_COUNTS.vendors },
  { label: "Catalog & SKUs", icon: "inventory_2" },
  { label: "Category Management", icon: "category", count: NAV_COUNTS.categories },
  { label: "Payouts & UPI", icon: "account_balance" },
  { label: "Disputes & SLA", icon: "gavel", count: NAV_COUNTS.disputes, countStyle: "alert" },
  { label: "Platform Settings", icon: "tune" },
];

const countClass = {
  plain: "text-admin-sidebar-muted",
  pill: "rounded-full border border-admin-sidebar-border bg-admin-sidebar-surface px-2 py-0.5 text-admin-sidebar-text",
  alert: "rounded-full bg-light-error px-2 py-0.5 text-light-on-error",
};

const navItemClass =
  "flex shrink-0 items-center justify-between gap-gutter-sm rounded-md px-3 py-2.5 font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-sidebar-text";
const inactiveClass =
  "text-admin-sidebar-muted hover:bg-admin-sidebar-surface hover:text-admin-sidebar-text";

const SidebarItem = ({ label, icon, to, count, countStyle = "plain" }: NavItem) => {
  const content = (active: boolean) => (
    <>
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
        <Icon name={icon} filled={active} className="text-[16px]" />
        <span>{label}</span>
      </span>
      {count !== undefined && (
        <span className={cn("font-mono text-mono-sm tabular-nums", countClass[countStyle])}>{formatNumber(count)}</span>
      )}
    </>
  );

  if (!to) {
    return (
      <button type="button" aria-disabled="true" title="Coming soon" className={cn(navItemClass, inactiveClass)}>
        {content(false)}
      </button>
    );
  }
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        cn(navItemClass, isActive ? "bg-light-on-primary text-light-primary" : inactiveClass)
      }
    >
      {({ isActive }) => content(isActive)}
    </NavLink>
  );
};

const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : name.slice(0, 2)).toUpperCase();
};

/** Admin console frame: dark sidebar with navigation and the signed-in admin, page on the right. */
export const AdminLayout = () => {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  const signOutButton = (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      disabled={signingOut}
      aria-label="Sign out"
      title="Sign out"
      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-admin-sidebar-muted transition-colors duration-state-change hover:bg-admin-sidebar-surface hover:text-admin-sidebar-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-sidebar-text"
    >
      {signingOut ? <Spinner /> : <Icon name="logout" className="text-[18px]" />}
    </button>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-light-surface lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-admin-sidebar-border bg-admin-sidebar text-admin-sidebar-text lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-gutter-sm border-b border-admin-sidebar-border px-gutter-lg py-gutter-md">
            <AdminBrand compact />
            <div className="lg:hidden">{signOutButton}</div>
          </div>
          <nav aria-label="Admin navigation" className="flex flex-row gap-1 overflow-x-auto p-gutter-md lg:flex-col">
            {NAV_ITEMS.map((item) => (
              <SidebarItem key={item.label} {...item} />
            ))}
          </nav>
        </div>

        <div className="hidden flex-col gap-gutter-sm border-t border-admin-sidebar-border p-gutter-md lg:flex">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-admin-sidebar-border bg-admin-sidebar-surface font-label text-label-sm text-admin-sidebar-text"
            >
              {initialsOf(user?.name ?? "")}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-label text-label-md leading-tight text-admin-sidebar-text">{user?.name}</span>
              <span className="truncate font-label text-label-sm text-admin-sidebar-muted" title={user?.email}>
                {user?.email}
              </span>
            </div>
            {signOutButton}
          </div>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-md border border-admin-sidebar-border bg-admin-sidebar-surface px-3 py-2 font-label text-label-sm text-admin-sidebar-text transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-sidebar-text"
          >
            <span>View Storefront</span>
            <Icon name="open_in_new" className="text-[14px]" />
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
};
