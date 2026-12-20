import { Icon } from "../../../components/ui/Icon";
import { cn } from "../../../lib/cn";
import { formatNumber, formatRupees } from "../../../lib/format";
import type { Kpis } from "../sampleData";

interface KpiCardProps {
  label: string;
  icon: string;
  value: string;
  badge: string;
  badgeTone?: "success" | "neutral";
  note: string;
}

const KpiCard = ({ label, icon, value, badge, badgeTone = "neutral", note }: KpiCardProps) => (
  <article className="flex h-full flex-col justify-between gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
    <div className="flex items-center justify-between gap-2">
      <h2 className="font-label text-label-md text-light-on-surface-variant">{label}</h2>
      <Icon name={icon} className="text-[16px] text-light-on-surface" />
    </div>
    <div className="flex flex-col gap-1">
      <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">{value}</span>
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center rounded-sm px-2 py-0.5 font-mono text-mono-sm whitespace-nowrap tabular-nums",
            badgeTone === "success"
              ? "bg-success-container text-on-success-container"
              : "bg-light-surface-container text-light-on-surface"
          )}
        >
          {badge}
        </span>
        <span className="font-label text-label-sm text-light-on-surface-variant">{note}</span>
      </div>
    </div>
  </article>
);

/** The badges and notes are sample text too, until the dashboard is wired up. */
export const KpiCards = ({ kpis }: { kpis: Kpis }) => (
  <section
    aria-label="Key platform metrics"
    className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
  >
    <KpiCard
      label="Gross Merchandise Value"
      icon="payments"
      value={formatRupees(kpis.grossMerchandiseValue)}
      badge="+14.2%"
      badgeTone="success"
      note="vs previous period"
    />
    <KpiCard
      label="Orders Processed"
      icon="local_shipping"
      value={formatNumber(kpis.ordersProcessed)}
      badge="98.4% SLA"
      note="on-time dispatch"
    />
    <KpiCard
      label="Active Verified Vendors"
      icon="verified"
      value={formatNumber(kpis.activeVendors)}
      badge="+32"
      badgeTone="success"
      note="onboarded this week"
    />
    <KpiCard
      label="Avg. Order Value (AOV)"
      icon="monitoring"
      value={formatRupees(kpis.averageOrderValue)}
      badge="68% UPI"
      note="Razorpay share"
    />
  </section>
);
