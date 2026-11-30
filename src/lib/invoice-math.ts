/* Money terms for invoices, kept pure so they can be tested: totals, balance due, late fees, ageing and the statements. */

export type Line = { text: string; qty: number; priceUsd: number };
export type PayRow = { kind: "PAYMENT" | "REFUND" | "CREDIT"; amountUsd: number };

/** Subtotal of the lines, minus the discount, plus tax on what is left. Whole dollars. */
export function invoiceTotals(lines: Line[], discountUsd = 0, taxPct = 0) {
  const subtotal = lines.reduce((a, l) => a + Math.round(l.priceUsd * l.qty), 0);
  const discount = Math.min(Math.max(0, Math.round(discountUsd)), subtotal);
  const taxable = subtotal - discount;
  const tax = Math.round((taxable * Math.max(0, taxPct)) / 100);
  return { subtotal, discount, taxable, tax, total: taxable + tax };
}

/**
 * What the client paid, got back or was let off, and what is still owed.
 * Older invoices marked paid before payments were recorded count as fully paid.
 */
export function invoiceBalance(inv: { totalUsd: number; status: string }, payments: PayRow[]) {
  const sum = (k: PayRow["kind"]) => payments.filter((p) => p.kind === k).reduce((a, p) => a + p.amountUsd, 0);
  let paid = sum("PAYMENT");
  const refunded = sum("REFUND"), credited = sum("CREDIT");
  if (inv.status === "PAID" && payments.length === 0) paid = inv.totalUsd;
  const owed = inv.status === "CANCELLED" ? 0 : inv.totalUsd - credited;
  const net = paid - refunded;
  const due = Math.max(0, owed - net);
  const state = inv.status === "CANCELLED" ? "cancelled" : due === 0 && owed >= 0 ? (net > owed ? "overpaid" : "paid") : net > 0 ? "partial" : "unpaid";
  return { paid, refunded, credited, net, owed, due, overpaid: Math.max(0, net - owed), state } as const;
}

/** Late fee: a percent of what is still owed for each started month after the due date. */
export function lateFee(dueUsd: number, dueAt: Date, now: Date, pctPerMonth: number) {
  if (dueUsd <= 0 || pctPerMonth <= 0 || now <= dueAt) return { months: 0, fee: 0 };
  const days = Math.floor((now.getTime() - dueAt.getTime()) / 864e5);
  const months = Math.max(1, Math.ceil(days / 30));
  return { months, fee: Math.round((dueUsd * pctPerMonth * months) / 100) };
}

export const AGE_BUCKETS = ["Not due yet", "1-30 days late", "31-60 days late", "61-90 days late", "Over 90 days late"] as const;

/** Money still owed, grouped by how late it is (receivables ageing). */
export function ageing(rows: { dueUsd: number; dueAt: Date }[], now: Date) {
  const out = AGE_BUCKETS.map((label) => ({ label, amount: 0, count: 0 }));
  for (const r of rows) {
    if (r.dueUsd <= 0) continue;
    const late = Math.floor((now.getTime() - r.dueAt.getTime()) / 864e5);
    const i = late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4;
    out[i].amount += r.dueUsd; out[i].count++;
  }
  return out;
}

export type Tx = { type: "INCOME" | "EXPENSE"; category: string; amountUsd: number };

/** Income statement (profit and loss): sales less refunds, costs by type, net profit and margin. */
export function profitAndLoss(tx: Tx[]) {
  const by = (type: Tx["type"], filter: (t: Tx) => boolean) => {
    const m = new Map<string, number>();
    for (const t of tx) if (t.type === type && filter(t)) m.set(t.category, (m.get(t.category) ?? 0) + t.amountUsd);
    return [...m.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  };
  const revenue = by("INCOME", (t) => t.category !== "refund");
  const refunds = -tx.filter((t) => t.type === "INCOME" && t.category === "refund").reduce((a, t) => a + t.amountUsd, 0);
  const gross = revenue.reduce((a, r) => a + r.amount, 0);
  const netRevenue = gross - refunds;
  const direct = by("EXPENSE", (t) => DIRECT_COSTS.includes(t.category));
  const directTotal = direct.reduce((a, r) => a + r.amount, 0);
  const overhead = by("EXPENSE", (t) => !DIRECT_COSTS.includes(t.category));
  const overheadTotal = overhead.reduce((a, r) => a + r.amount, 0);
  const grossProfit = netRevenue - directTotal;
  const netProfit = grossProfit - overheadTotal;
  return {
    revenue, gross, refunds, netRevenue, direct, directTotal, grossProfit, overhead, overheadTotal, netProfit,
    grossMargin: netRevenue ? Math.round((grossProfit / netRevenue) * 100) : 0,
    netMargin: netRevenue ? Math.round((netProfit / netRevenue) * 100) : 0,
  };
}
/** Costs that go straight into the work for clients (cost of sales); the rest is running the business (overheads). */
export const DIRECT_COSTS = ["salaries", "freelancers", "equipment", "transport"];

/** Cash at the start and end of a period, from the opening balance and every money movement and owner draw. */
export function cashFlow(opening: number, before: { inUsd: number; outUsd: number; drawn: number }, during: { inUsd: number; outUsd: number; drawn: number }) {
  const start = opening + before.inUsd - before.outUsd - before.drawn;
  const end = start + during.inUsd - during.outUsd - during.drawn;
  return { start, moneyIn: during.inUsd, moneyOut: during.outUsd, drawn: during.drawn, change: end - start, end };
}

/** Next number in a series like RC-1001 or CN-1001. */
export function nextNumber(prefix: string, existing: string[]) {
  const max = existing.filter((n) => n.startsWith(prefix + "-")).map((n) => Number(n.slice(prefix.length + 1))).filter(Number.isFinite).reduce((a, b) => Math.max(a, b), 1000);
  return `${prefix}-${max + 1}`;
}

/** Reads invoice lines typed one per line: "Reel 150", "3 x Photo 40", "Drone day, $200". */
export function parseLines(text: string): Line[] {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const q = l.match(/^(\d+)\s*[x×*]\s*(.+)$/i);
    const qty = q ? Math.max(1, Number(q[1])) : 1;
    const rest = q ? q[2] : l;
    const m = rest.match(/^(.*?)[\s,;:]+\$?(\d+(?:\.\d+)?)$/);
    return m ? { text: m[1], qty, priceUsd: Math.round(Number(m[2])) } : { text: rest, qty, priceUsd: 0 };
  });
}

/** Payment terms in plain words. */
export const TERMS = [0, 7, 14, 30] as const;
