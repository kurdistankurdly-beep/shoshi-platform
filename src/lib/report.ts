import "server-only";
import { db } from "./db";
import { projectMoney, sideShare } from "./money";

type Sum = { income: number; cost: number; profit: number };
const sum = (): Sum => ({ income: 0, cost: 0, profit: 0 });

/** Everything the owner's monthly report shows, for one calendar month (m0 is 0 for January). */
export async function monthReport(y: number, m0: number) {
  const from = new Date(y, m0, 1);
  const to = new Date(y, m0 + 1, 1);
  const prevFrom = new Date(y, m0 - 1, 1);
  const [tx, prevTx, issued, outstanding, delivered, started, logs, doneTasks, published] = await Promise.all([
    db.transaction.findMany({ where: { date: { gte: from, lt: to } }, include: { project: { include: { client: true } } } }),
    db.transaction.findMany({ where: { date: { gte: prevFrom, lt: from } } }),
    db.invoice.findMany({ where: { issuedAt: { gte: from, lt: to }, status: { not: "CANCELLED" } } }),
    db.invoice.findMany({ where: { status: { in: ["SENT", "OVERDUE"] }, issuedAt: { lt: to } }, include: { client: true }, orderBy: { dueAt: "asc" } }),
    db.project.findMany({ where: { status: "DELIVERED", dueDate: { gte: from, lt: to } }, include: { client: true, timeLogs: { include: { user: true } } } }),
    db.project.count({ where: { startDate: { gte: from, lt: to }, status: { not: "CANCELLED" } } }),
    db.timeLog.findMany({ where: { date: { gte: from, lt: to } }, include: { user: true } }),
    db.task.findMany({ where: { completedAt: { gte: from, lt: to } }, select: { assigneeId: true, dueAt: true, completedAt: true } }),
    db.contentPost.count({ where: { status: "PUBLISHED", date: { gte: from, lt: to } } }),
  ]);

  const paidInvoices = await db.invoice.findMany({ where: { id: { in: tx.map((t) => t.invoiceId).filter((x): x is string => !!x) } }, include: { client: true } });
  const invoiceClient = new Map(paidInvoices.map((i) => [i.id, i.client.company]));
  const total = sum(), prev = sum();
  const sides = { PRODUCTION: sum(), DEV: sum() };
  const incomeBy = new Map<string, number>(), costBy = new Map<string, number>(), clientBy = new Map<string, number>();
  for (const t of tx) {
    const inc = t.type === "INCOME";
    if (inc) total.income += t.amountUsd; else total.cost += t.amountUsd;
    for (const s of ["PRODUCTION", "DEV"] as const) {
      const share = sideShare(t.amountUsd, t.side, s);
      if (inc) sides[s].income += share; else sides[s].cost += share;
    }
    const by = inc ? incomeBy : costBy;
    by.set(t.category, (by.get(t.category) ?? 0) + t.amountUsd);
    const client = (t.invoiceId && invoiceClient.get(t.invoiceId)) || t.project?.client.company;
    if (inc && client) clientBy.set(client, (clientBy.get(client) ?? 0) + t.amountUsd);
  }
  for (const t of prevTx) if (t.type === "INCOME") prev.income += t.amountUsd; else prev.cost += t.amountUsd;
  for (const s of [total, prev, sides.PRODUCTION, sides.DEV]) s.profit = s.income - s.cost;

  const team = new Map<string, { name: string; minutes: number; cost: number; done: number; onTime: number }>();
  for (const l of logs) {
    const r = team.get(l.userId) ?? { name: l.user.name, minutes: 0, cost: 0, done: 0, onTime: 0 };
    r.minutes += l.minutes; r.cost += (l.minutes / 60) * l.user.hourlyCost;
    team.set(l.userId, r);
  }
  for (const d of doneTasks) {
    const r = d.assigneeId ? team.get(d.assigneeId) : undefined;
    if (!r) continue;
    r.done++;
    if (!d.dueAt || (d.completedAt && d.completedAt <= d.dueAt)) r.onTime++;
  }
  const sorted = (m: Map<string, number>) => [...m.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);

  return {
    total, prev, sides,
    incomeBy: sorted(incomeBy), costBy: sorted(costBy), clients: sorted(clientBy).slice(0, 5),
    invoices: { issued: issued.length, issuedUsd: issued.reduce((a, i) => a + i.totalUsd, 0), outstanding: outstanding.map((i) => ({ number: i.number, client: i.client.company, amount: i.totalUsd, dueAt: i.dueAt, late: i.dueAt < to })) },
    delivered: delivered.map((p) => {
      const m = projectMoney(p, p.timeLogs.map((l) => ({ minutes: l.minutes, hourlyCost: l.user.hourlyCost })));
      return { code: p.code, title: p.title, client: p.client.company, price: p.priceUsd, profit: m.profit, margin: m.margin };
    }),
    started, published,
    team: [...team.values()].sort((a, b) => b.minutes - a.minutes),
  };
}
