import { useState } from "react";
import { cn } from "../../../lib/cn";
import { formatRupees } from "../../../lib/format";
import type { OrderStatus, RecentOrder } from "../sampleData";

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  dispatched: { label: "Dispatched", className: "bg-success-container text-on-success-container" },
  processing: { label: "Processing", className: "bg-warning-container text-on-warning-container" },
  flagged: { label: "Flagged", className: "bg-light-error-container text-light-on-error-container" },
};

const FILTERS = ["all", "dispatched", "processing", "flagged"] as const;
type Filter = (typeof FILTERS)[number];

interface RecentOrdersProps {
  orders: RecentOrder[];
  /** Text from the search box in the top bar. */
  search: string;
}

export const RecentOrders = ({ orders, search }: RecentOrdersProps) => {
  const [filter, setFilter] = useState<Filter>("all");

  const query = search.trim().toLowerCase();
  const visible = orders.filter(
    (order) =>
      (filter === "all" || order.status === filter) &&
      `#${order.id} ${order.customer} ${order.vendor} ${order.method}`.toLowerCase().includes(query)
  );

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest xl:col-span-8">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant p-gutter-md sm:px-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface">Recent Orders</h2>
          <span role="status" className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {visible.length} {visible.length === 1 ? "row" : "rows"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter orders by status">
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={cn(
                "cursor-pointer rounded-full px-3 py-1 font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2",
                filter === option
                  ? "bg-light-primary text-light-on-primary"
                  : "bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface"
              )}
            >
              {option === "all" ? "All" : STATUS[option].label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
              <th scope="col" className="px-gutter-md py-3">Order ID</th>
              <th scope="col" className="px-gutter-md py-3">Customer</th>
              <th scope="col" className="px-gutter-md py-3">Primary Vendor</th>
              <th scope="col" className="px-gutter-md py-3">Method</th>
              <th scope="col" className="px-gutter-md py-3 text-right">Amount</th>
              <th scope="col" className="px-gutter-md py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
            {visible.map((order) => (
              <tr
                key={order.id}
                className="transition-colors duration-state-change hover:bg-light-surface-container-low/60"
              >
                <td className="px-gutter-md py-3 font-mono text-mono-sm whitespace-nowrap text-light-on-surface tabular-nums">
                  #{order.id}
                </td>
                <td className="px-gutter-md py-3 text-light-on-surface">{order.customer}</td>
                <td className="px-gutter-md py-3 text-light-on-surface-variant">{order.vendor}</td>
                <td className="px-gutter-md py-3 font-mono text-mono-sm text-light-on-surface-variant">{order.method}</td>
                <td className="px-gutter-md py-3 text-right font-mono text-mono-sm text-light-on-surface tabular-nums">
                  {formatRupees(order.amount)}
                </td>
                <td className="px-gutter-md py-3">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm",
                      STATUS[order.status].className
                    )}
                  >
                    {STATUS[order.status].label}
                  </span>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-gutter-md py-gutter-xl text-center text-light-on-surface-variant">
                  No orders match your search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
};
