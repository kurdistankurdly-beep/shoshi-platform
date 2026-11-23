// Goals that count themselves from the system's own numbers. No database here, so it is easy to test.
import { k } from "./admin-dict";

export const AUTO_METRICS = {
  income: { label: k("Income this quarter (USD)"), unit: "$" },
  profit: { label: k("Profit this quarter (USD)"), unit: "$" },
  monthly_clients: { label: k("Clients on a monthly package"), unit: "clients" },
  deals_won: { label: k("Deals won this quarter"), unit: "deals" },
} as const;
export type AutoMetric = keyof typeof AUTO_METRICS;
export const isAuto = (m: string | null | undefined): m is AutoMetric => !!m && m in AUTO_METRICS;

/** "2026-Q4" → first day of the quarter and first day of the next one. Null if the text is not a quarter. */
export function quarterRange(q: string): [Date, Date] | null {
  const m = /^(\d{4})-Q([1-4])$/.exec(q.trim());
  if (!m) return null;
  const y = Number(m[1]), i = Number(m[2]) - 1;
  return [new Date(y, i * 3, 1), new Date(y, i * 3 + 3, 1)];
}

/** The quarter a date falls in, like "2026-Q4". */
export const quarterOf = (d: Date) => `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;

/**
 * On track, at risk or behind, by comparing progress with how much of the quarter has passed.
 * Counts that are not about a period (like clients on a package) compare with the target directly.
 */
export function goalPace(current: number, target: number, range: [Date, Date] | null, now: Date, periodic = true): "ON_TRACK" | "AT_RISK" | "BEHIND" | "DONE" {
  if (target > 0 && current >= target) return "DONE";
  const progress = target > 0 ? current / target : 0;
  let expected = 1;
  if (periodic && range) {
    expected = Math.min(1, (now.getTime() - range[0].getTime()) / (range[1].getTime() - range[0].getTime()));
    if (expected < 0.1) return "ON_TRACK"; // too early in the quarter to judge
  }
  if (!periodic && range && now < range[0]) return "ON_TRACK";
  if (progress >= expected * 0.9) return "ON_TRACK";
  return progress >= expected * 0.6 ? "AT_RISK" : "BEHIND";
}
