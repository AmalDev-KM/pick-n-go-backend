import { cn } from "../../../lib/cn";
import { formatLakhs, formatRupees } from "../../../lib/format";
import type { DailyRevenue } from "../sampleData";

/** Darker bar = closer to the best day. */
const barColour = (share: number): string => {
  if (share === 1) return "bg-light-primary";
  if (share >= 0.95) return "bg-light-primary-container";
  if (share >= 0.8) return "bg-light-secondary";
  return "border border-light-outline-variant bg-light-surface-container-highest";
};

export const RevenueChart = ({ days }: { days: DailyRevenue[] }) => {
  const total = days.reduce((sum, { amount }) => sum + amount, 0);
  const peak = days.reduce((best, day) => (day.amount > best.amount ? day : best));

  return (
    <article className="flex flex-col justify-between gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg xl:col-span-8">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-title text-title-lg text-light-on-surface">Daily Gross Revenue</h2>
          <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
            {days[0].date} – {days[days.length - 1].date} · Peak {formatRupees(peak.amount)} on {peak.day}
          </p>
        </div>
        <span className="rounded-sm border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 font-mono text-mono-sm text-light-on-surface tabular-nums">
          NET: {formatRupees(total)}
        </span>
      </div>

      <ul className="grid grid-cols-7 items-end gap-gutter-sm pt-gutter-md">
        {days.map((day) => {
          const share = day.amount / peak.amount;
          const labelClass = day === peak ? "font-bold text-light-on-surface" : "text-light-on-surface-variant";
          return (
            <li key={day.date} className="group relative flex flex-col items-center gap-2">
              <span className="sr-only">
                {day.day}, {day.date}: {formatRupees(day.amount)}
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-8 z-10 rounded-sm bg-light-inverse-surface px-2 py-1 font-mono text-mono-sm whitespace-nowrap text-light-inverse-on-surface opacity-0 transition-opacity duration-state-change group-first:left-0 group-last:right-0 group-hover:opacity-100"
              >
                {day.date} · {formatRupees(day.amount)}
              </span>
              <span
                aria-hidden="true"
                className={cn("hidden font-mono text-mono-sm tabular-nums sm:inline", labelClass)}
              >
                {formatLakhs(day.amount)}
              </span>
              <div aria-hidden="true" className="flex h-44 w-full items-end">
                <div className={cn("w-full rounded-t-sm", barColour(share))} style={{ height: `${share * 100}%` }} />
              </div>
              <span aria-hidden="true" className={cn("font-label text-label-sm", labelClass)}>
                {day.day}
              </span>
            </li>
          );
        })}
      </ul>
    </article>
  );
};
