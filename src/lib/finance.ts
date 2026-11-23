import "server-only";
import type { Side } from "@prisma/client";
import { db } from "./db";
import { projectMoney, sideShare } from "./money";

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
    const amt = sideShare(t.amountUsd, t.side, side);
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
  for (const t of tx) map.set(t.category, (map.get(t.category) ?? 0) + sideShare(t.amountUsd, t.side, side));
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
    const m = projectMoney(p, p.timeLogs.map((l) => ({ minutes: l.minutes, hourlyCost: l.user.hourlyCost })));
    return {
      id: p.id, code: p.code, title: p.title, client: p.client.company, side: p.side, service: p.service, status: p.status, price: p.priceUsd,
      cost: m.cost, profit: m.profit, hoursUsed: m.hoursUsed, budgetHours: p.budgetHours, overBudget: m.overBudget, margin: m.margin,
    };
  });
}
