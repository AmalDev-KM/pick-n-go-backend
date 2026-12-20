import { useState } from "react";
import { Icon } from "../../../components/ui/Icon";
import { cn } from "../../../lib/cn";
import { KpiCards } from "../components/KpiCards";
import { OperationsCard } from "../components/OperationsCard";
import { RecentOrders } from "../components/RecentOrders";
import { RevenueChart } from "../components/RevenueChart";
import { TopVendors } from "../components/TopVendors";
import {
  DAILY_REVENUE,
  KPIS,
  OPERATIONS,
  RECENT_ORDERS,
  REPORT_DATE,
  TOP_VENDORS,
  type TimeRange,
} from "../sampleData";

const RANGES: { value: TimeRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
];

export const AdminDashboardPage = () => {
  const [range, setRange] = useState<TimeRange>("7d");
  const [search, setSearch] = useState("");

  return (
    <>
      <header className="z-20 flex flex-col justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-md sm:px-gutter-lg md:sticky md:top-0 md:flex-row md:items-center">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-light-on-surface">Platform Overview</h1>
            {/* The design says "LIVE · IST": use that once the page shows real data. */}
            <span className="inline-flex items-center rounded-sm border border-light-outline-variant bg-light-surface-container px-2 py-0.5 font-mono text-mono-sm whitespace-nowrap text-light-on-surface">
              SAMPLE DATA
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
            {REPORT_DATE} · Marketplace Ops &amp; Ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm md:justify-end">
          <div
            className="inline-flex items-center rounded-md border border-light-outline-variant bg-light-surface-container-low p-1"
            role="group"
            aria-label="Timeframe"
          >
            {RANGES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={range === value}
                onClick={() => setRange(value)}
                className={cn(
                  "cursor-pointer rounded-sm px-2.5 py-1 font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary",
                  range === value
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[16px] text-light-on-surface-variant"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order # or vendor..."
              aria-label="Search recent orders"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest py-2 pr-3 pl-9 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </div>

          {/* Does nothing yet: there is no ledger to export. */}
          <button
            type="button"
            aria-disabled="true"
            title="Coming soon"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary transition duration-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <Icon name="download" className="text-[16px]" />
            <span>Export Ledger</span>
          </button>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg p-gutter-md sm:p-gutter-lg">
        <KpiCards kpis={KPIS[range]} />
        <section className="grid grid-cols-1 items-stretch gap-gutter-md xl:grid-cols-12">
          <RevenueChart days={DAILY_REVENUE} />
          <OperationsCard operations={OPERATIONS} />
        </section>
        <section className="grid grid-cols-1 items-start gap-gutter-md xl:grid-cols-12">
          <RecentOrders orders={RECENT_ORDERS} search={search} />
          <TopVendors vendors={TOP_VENDORS} />
        </section>
      </main>
    </>
  );
};
