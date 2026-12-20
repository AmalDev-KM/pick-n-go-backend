/*
 * SAMPLE DATA from the Stitch design. Nothing here is real.
 * To wire up the dashboard, replace these constants with API calls that return the same types.
 */

export type TimeRange = "today" | "7d" | "30d";

export interface Kpis {
  grossMerchandiseValue: number;
  ordersProcessed: number;
  activeVendors: number;
  averageOrderValue: number;
}

export interface DailyRevenue {
  /** Short weekday, e.g. "Sat". */
  day: string;
  /** e.g. "Dec 19". */
  date: string;
  amount: number;
}

export interface Operations {
  settlementRatePercent: number;
  pendingPayouts: number;
  openReturnPickups: number;
  averageDispatchHours: number;
  flaggedChargebacks: number;
}

export type OrderStatus = "dispatched" | "processing" | "flagged";

export interface RecentOrder {
  id: string;
  customer: string;
  vendor: string;
  method: "UPI" | "CARD";
  amount: number;
  status: OrderStatus;
}

export interface TopVendor {
  name: string;
  city: string;
  fulfillmentPercent: number;
  revenue: number;
}

export const REPORT_DATE = "Dec 19, 2026";

export const KPIS: Record<TimeRange, Kpis> = {
  today: { grossMerchandiseValue: 842_100, ordersProcessed: 3_184, activeVendors: 1_248, averageOrderValue: 2_644 },
  "7d": { grossMerchandiseValue: 4_892_410, ordersProcessed: 18_420, activeVendors: 1_248, averageOrderValue: 2_656 },
  "30d": { grossMerchandiseValue: 19_460_820, ordersProcessed: 72_910, activeVendors: 1_248, averageOrderValue: 2_669 },
};

export const DAILY_REVENUE: DailyRevenue[] = [
  { day: "Sun", date: "Dec 13", amount: 543_210 },
  { day: "Mon", date: "Dec 14", amount: 614_400 },
  { day: "Tue", date: "Dec 15", amount: 684_300 },
  { day: "Wed", date: "Dec 16", amount: 643_900 },
  { day: "Thu", date: "Dec 17", amount: 754_100 },
  { day: "Fri", date: "Dec 18", amount: 810_400 },
  { day: "Sat", date: "Dec 19", amount: 842_100 },
];

export const OPERATIONS: Operations = {
  settlementRatePercent: 99.7,
  pendingPayouts: 614_800,
  openReturnPickups: 19,
  averageDispatchHours: 4.2,
  flaggedChargebacks: 3,
};

export const RECENT_ORDERS: RecentOrder[] = [
  { id: "PNG-84920", customer: "Aarav Mehta", vendor: "AudioCraft Labs", method: "UPI", amount: 20_646, status: "dispatched" },
  { id: "PNG-84919", customer: "Diya Nair", vendor: "Stride & Co.", method: "CARD", amount: 4_999, status: "processing" },
  { id: "PNG-84918", customer: "Kabir Sharma", vendor: "KeyCraft Studio", method: "UPI", amount: 6_499, status: "dispatched" },
  { id: "PNG-84917", customer: "Meera Iyer", vendor: "Lumen Atelier", method: "CARD", amount: 12_890, status: "flagged" },
  { id: "PNG-84916", customer: "Vikram Rao", vendor: "Hearthstone Home", method: "UPI", amount: 3_740, status: "dispatched" },
];

export const TOP_VENDORS: TopVendor[] = [
  { name: "AudioCraft Labs", city: "Bengaluru", fulfillmentPercent: 99.2, revenue: 1_142_000 },
  { name: "KeyCraft Studio", city: "Pune", fulfillmentPercent: 98.8, revenue: 874_500 },
  { name: "Stride & Co.", city: "Mumbai", fulfillmentPercent: 97.9, revenue: 691_200 },
  { name: "Hearthstone Home", city: "Jaipur", fulfillmentPercent: 99.5, revenue: 518_900 },
];

/** Counts shown next to the sidebar links. */
export const NAV_COUNTS = { orders: 148, vendors: 1_248, categories: 24, disputes: 7 };
