import { formatRupees } from "../../../lib/format";
import type { TopVendor } from "../sampleData";

export const TopVendors = ({ vendors }: { vendors: TopVendor[] }) => (
  <article className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg xl:col-span-4">
    <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
      <h2 className="font-title text-title-lg text-light-on-surface">Top Vendors</h2>
      <span className="font-mono text-mono-sm text-light-on-surface-variant">30D GMV</span>
    </div>

    <ul className="flex flex-col divide-y divide-light-outline-variant">
      {vendors.map(({ name, city, fulfillmentPercent, revenue }) => (
        <li key={name} className="flex items-center justify-between gap-2 py-2.5 last:pb-0">
          <div className="flex flex-col">
            <span className="font-title text-title-md text-light-on-surface">{name}</span>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {fulfillmentPercent}% fulfillment · {city}
            </span>
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">{formatRupees(revenue)}</span>
        </li>
      ))}
    </ul>
  </article>
);
