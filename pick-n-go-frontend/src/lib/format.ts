const number = new Intl.NumberFormat("en-IN");

/** 1248 -> "1,248" (Indian digit grouping) */
export const formatNumber = (value: number): string => number.format(value);

/** 4892410 -> "₹48,92,410" */
export const formatRupees = (value: number): string => `₹${number.format(value)}`;

/** 842100 -> "₹8.4L" */
export const formatLakhs = (value: number): string => `₹${(value / 100_000).toFixed(1)}L`;
