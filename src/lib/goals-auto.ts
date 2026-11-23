import "server-only";
import type { Side } from "@prisma/client";
import { db } from "./db";
import { sideShare } from "./money";
import { goalPace, isAuto, quarterRange, type AutoMetric } from "./goals";

/** Counts an automatic goal from the system's own numbers for its side and quarter. */
async function measure(metric: AutoMetric, side: Side, range: [Date, Date]) {
  const sides = side === "BOTH" ? undefined : { in: [side, "BOTH"] as Side[] };
  const filter = side === "BOTH" ? "ALL" : side;
  if (metric === "income" || metric === "profit") {
    const tx = await db.transaction.findMany({ where: { date: { gte: range[0], lt: range[1] }, ...(sides ? { side: sides } : {}) } });
    const sum = (type: "INCOME" | "EXPENSE") => tx.filter((x) => x.type === type).reduce((a, x) => a + sideShare(x.amountUsd, x.side, filter), 0);
    return Math.round(metric === "income" ? sum("INCOME") : sum("INCOME") - sum("EXPENSE"));
  }
  if (metric === "monthly_clients") {
    const subs = await db.subscription.findMany({ where: { active: true, ...(sides ? { package: { side: sides } } : {}) }, select: { clientId: true } });
    return new Set(subs.map((x) => x.clientId)).size;
  }
  return db.lead.count({ where: { stage: "WON", updatedAt: { gte: range[0], lt: range[1] }, ...(sides ? { side: sides } : {}) } });
}

/** Brings every automatic goal up to date (value and status). Cheap enough to run when a goals page opens. */
export async function refreshAutoGoals(now = new Date()) {
  const goals = await db.goal.findMany({ where: { metric: { not: null } } });
  for (const g of goals) {
    if (!isAuto(g.metric)) continue;
    const range = quarterRange(g.quarter);
    if (!range) continue;
    const current = await measure(g.metric, g.side, range);
    const status = goalPace(current, g.target, range, now);
    if (current !== g.current || status !== g.status) await db.goal.update({ where: { id: g.id }, data: { current, status } });
  }
}
