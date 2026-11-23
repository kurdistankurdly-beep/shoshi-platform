/* Pure money maths shared by the finance pages and the tests. */

export type Log = { minutes: number; hourlyCost: number };

/** Project profit: price minus staff time (hours × each person's hourly cost) minus extra costs. */
export function projectMoney(p: { priceUsd: number; extraCostUsd: number; budgetHours: number }, logs: Log[]) {
  const minutes = logs.reduce((a, l) => a + l.minutes, 0);
  const labour = logs.reduce((a, l) => a + (l.minutes / 60) * l.hourlyCost, 0);
  const cost = Math.round(labour + p.extraCostUsd);
  const profit = p.priceUsd - cost;
  const hoursUsed = minutes / 60;
  return {
    cost, profit, hoursUsed,
    overBudget: (p.budgetHours > 0 && hoursUsed > p.budgetHours) || (p.priceUsd > 0 && profit < 0),
    margin: p.priceUsd ? Math.round((profit / p.priceUsd) * 100) : null,
  };
}

/** Amount that counts for one side. Shared ("BOTH") money is split 50/50 when looking at one side. */
export function sideShare(amount: number, txSide: "PRODUCTION" | "DEV" | "BOTH", filter: "ALL" | "PRODUCTION" | "DEV") {
  if (filter === "ALL") return amount;
  if (txSide === "BOTH") return amount / 2;
  return txSide === filter ? amount : 0;
}

/** Which budget warning (if any) a new time log crosses: 0.8 = 80%, 1 = 100%. */
export function budgetLevelCrossed(beforeMin: number, afterMin: number, budgetHours: number): 0.8 | 1 | null {
  if (budgetHours <= 0) return null;
  const b = budgetHours * 60;
  if (beforeMin < b && afterMin >= b) return 1;
  if (beforeMin < b * 0.8 && afterMin >= b * 0.8) return 0.8;
  return null;
}

/** Month key used for monthly bills and salaries, e.g. "2026-11". */
export const periodOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Which side a person's salary is booked to. Managers work for both sides. */
export function salarySide(role: string): "PRODUCTION" | "DEV" | "BOTH" {
  return role === "DEVELOPER" ? "DEV" : role === "MANAGER" || role === "OWNER" ? "BOTH" : "PRODUCTION";
}

/** Next invoice number after the highest one so far (INV-1001 first). Compares numbers, not text, so INV-10000 follows INV-9999. */
export function nextInvoiceNumber(existing: string[]) {
  const max = existing.reduce((m, s) => Math.max(m, Number(s.replace(/\D/g, "")) || 0), 1000);
  return `INV-${max + 1}`;
}
