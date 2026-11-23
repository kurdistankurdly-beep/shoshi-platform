// Money the owner takes out of the business. It is not a cost (profit stays the same), but it leaves the bank.
// No database here, so it is easy to test.

export type OwnerPayInput = {
  /** This year's money in and out (all sides). */
  incomeYear: number;
  costYear: number;
  /** What the owner already took this year. */
  drawsYear: number;
  /** Costs of the last full months, used to keep one month in the bank as a safety cushion. */
  pastMonthCosts: number[];
};

export function ownerPay({ incomeYear, costYear, drawsYear, pastMonthCosts }: OwnerPayInput) {
  const profit = incomeYear - costYear;
  const kept = profit - drawsYear;
  const cushion = pastMonthCosts.length ? Math.round(pastMonthCosts.reduce((a, b) => a + b, 0) / pastMonthCosts.length) : 0;
  const safe = Math.max(0, kept - cushion);
  return { profit, drawn: drawsYear, kept, cushion, safe, level: kept < 0 ? ("over" as const) : safe === 0 ? ("tight" as const) : ("ok" as const) };
}
