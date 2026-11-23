// Money forecast for the coming months. No database here, so it is easy to test.
import { sideShare } from "./money";

type SideV = "PRODUCTION" | "DEV" | "BOTH";
type Filter = "ALL" | "PRODUCTION" | "DEV";
export type ForecastInput = {
  now: Date;
  months?: number;
  side?: Filter;
  /** Monthly packages that keep running. */
  packages: { priceUsd: number; side: SideV; endDate?: Date | null }[];
  /** Invoices not paid yet. Late ones are expected in the first month. */
  invoices: { totalUsd: number; dueAt: Date; side: SideV }[];
  /** Monthly salaries of active staff. */
  salaries: { amountUsd: number; side: SideV }[];
  /** Other costs (rent, gear, ads…) over the last few full months, oldest first: used as the usual monthly cost. */
  pastOtherCosts: number[];
};
export type ForecastRow = { key: string; start: Date; packages: number; invoices: number; income: number; salaries: number; other: number; cost: number; profit: number };

export function forecast({ now, months = 3, side = "ALL", packages, invoices, salaries, pastOtherCosts }: ForecastInput): ForecastRow[] {
  const share = (n: number, s: SideV) => sideShare(n, s, side);
  const usualOther = pastOtherCosts.length ? Math.round(pastOtherCosts.reduce((a, b) => a + b, 0) / pastOtherCosts.length) : 0;
  const pay = salaries.reduce((a, x) => a + share(x.amountUsd, x.side), 0);
  return Array.from({ length: months }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() + 1 + i, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const pk = packages.filter((p) => !p.endDate || p.endDate >= start).reduce((a, p) => a + share(p.priceUsd, p.side), 0);
    const inv = invoices.filter((x) => (i === 0 ? x.dueAt < end : x.dueAt >= start && x.dueAt < end)).reduce((a, x) => a + share(x.totalUsd, x.side), 0);
    const income = Math.round(pk + inv), cost = Math.round(pay + usualOther);
    return { key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`, start, packages: Math.round(pk), invoices: Math.round(inv), income, salaries: Math.round(pay), other: usualOther, cost, profit: income - cost };
  });
}
