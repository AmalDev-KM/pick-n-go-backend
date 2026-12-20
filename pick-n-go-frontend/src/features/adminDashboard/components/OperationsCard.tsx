import { formatNumber, formatRupees } from "../../../lib/format";
import type { Operations } from "../sampleData";

export const OperationsCard = ({ operations }: { operations: Operations }) => {
  const rows = [
    { label: "Razorpay Settlement Rate", value: `${operations.settlementRatePercent}%` },
    { label: "Pending Vendor Payouts", value: formatRupees(operations.pendingPayouts) },
    { label: "Open Return Pickups", value: formatNumber(operations.openReturnPickups) },
    { label: "Avg. Hub Dispatch SLA", value: `${operations.averageDispatchHours} hrs` },
  ];

  return (
    <article className="flex flex-col justify-between gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg xl:col-span-4">
      <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
        <h2 className="font-title text-title-lg text-light-on-surface">Operations &amp; Payouts</h2>
        <span className="inline-flex items-center rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
          Healthy
        </span>
      </div>

      <dl className="flex flex-col divide-y divide-light-outline-variant">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-2 py-2.5">
            <dt className="font-body text-body-md text-light-on-surface-variant">{label}</dt>
            <dd className="font-mono text-mono-sm text-light-on-surface tabular-nums">{value}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-2 pt-2.5">
          <dt className="font-body text-body-md text-light-on-surface-variant">Flagged Chargebacks</dt>
          <dd className="rounded-sm bg-warning-container px-2 py-0.5 font-mono text-mono-sm text-on-warning-container tabular-nums">
            {formatNumber(operations.flaggedChargebacks)}
          </dd>
        </div>
      </dl>
    </article>
  );
};
