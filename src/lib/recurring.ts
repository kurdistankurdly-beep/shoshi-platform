// Monthly bills (rent, internet, software). No database here, so it is easy to test.

export type RecurringLike = { active: boolean; day: number; lastPeriod: string | null };

/** "2026-11" for a date. */
export const periodKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** A bill is due once a month, on or after its day (so a missed morning still catches up). */
export function recurringDue(r: RecurringLike, now: Date) {
  return r.active && r.lastPeriod !== periodKey(now) && now.getDate() >= Math.min(Math.max(1, r.day), 28);
}

/** A day of the month the form can trust: whole number between 1 and 28. */
export const cleanDay = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(28, Math.max(1, n)) : 1;
};

/** The total of all active bills, for one month. */
export const monthlyTotal = (rows: { active: boolean; amountUsd: number }[]) => rows.filter((r) => r.active).reduce((a, r) => a + r.amountUsd, 0);
