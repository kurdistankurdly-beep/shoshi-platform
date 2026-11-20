import "server-only";
import type { Side } from "@prisma/client";
import { db } from "./db";

export type SideFilter = "ALL" | "PRODUCTION" | "DEV";

const sideWhere = (s: SideFilter) => (s === "ALL" ? {} : { side: { in: [s, "BOTH"] as Side[] } });

/** Income, costs and profit for the last n months (oldest first). Shared BOTH costs are split 50/50 when filtering by side. */
export async function monthly(months = 6, side: SideFilter = "ALL") {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const tx = await db.transaction.findMany({ where: { date: { gte: start }, ...sideWhere(side) } });
  const rows = Array.from({ length: months }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-GB", { month: "short" }), income: 0, cost: 0, profit: 0 };
  });
  for (const t of tx) {
    const r = rows.find((x) => x.key === `${t.date.getFullYear()}-${t.date.getMonth()}`);
    if (!r) continue;
    const amt = side !== "ALL" && t.side === "BOTH" ? t.amountUsd / 2 : t.amountUsd;
    if (t.type === "INCOME") r.income += amt; else r.cost += amt;
  }
  rows.forEach((r) => (r.profit = r.income - r.cost));
  return rows;
}

export async function costBreakdown(side: SideFilter = "ALL") {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const tx = await db.transaction.findMany({ where: { type: "EXPENSE", date: { gte: start }, ...sideWhere(side) } });
  const map = new Map<string, number>();
  for (const t of tx) map.set(t.category, (map.get(t.category) ?? 0) + (side !== "ALL" && t.side === "BOTH" ? t.amountUsd / 2 : t.amountUsd));
  return [...map.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
}

/** Price minus staff hours (at each person's hourly cost) minus extra costs. */
export async function projectProfits(where: { side?: Side; id?: string } = {}) {
  const projects = await db.project.findMany({
    where: { status: { not: "CANCELLED" }, ...(where.side ? { side: where.side } : {}), ...(where.id ? { id: where.id } : {}) },
    include: { client: true, timeLogs: { include: { user: true } } },
    orderBy: { startDate: "desc" },
  });
  return projects.map((p) => {
    const minutes = p.timeLogs.reduce((a, l) => a + l.minutes, 0);
    const labour = p.timeLogs.reduce((a, l) => a + (l.minutes / 60) * l.user.hourlyCost, 0);
    const cost = Math.round(labour + p.extraCostUsd);
    const profit = p.priceUsd - cost;
    const hoursUsed = minutes / 60;
    return {
      id: p.id, code: p.code, title: p.title, client: p.client.company, side: p.side, status: p.status, price: p.priceUsd, cost, profit,
      hoursUsed, budgetHours: p.budgetHours, overBudget: (p.budgetHours > 0 && hoursUsed > p.budgetHours) || (p.priceUsd > 0 && profit < 0),
      margin: p.priceUsd ? Math.round((profit / p.priceUsd) * 100) : null,
    };
  });
}
