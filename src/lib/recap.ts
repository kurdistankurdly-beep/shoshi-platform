import "server-only";
import { db } from "./db";

/** "2026-11" → year and zero-based month, or null when it is not a real month. */
export function parseMonth(s: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(s);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return null;
  return { y: Number(m[1]), m0: Number(m[2]) - 1 };
}

/** What Shoshi did for one client in one month: the numbers behind the client's monthly recap. */
export async function clientRecap(clientId: string, y: number, m0: number) {
  const from = new Date(y, m0, 1), to = new Date(y, m0 + 1, 1), after = new Date(y, m0 + 2, 1);
  const inMonth = { gte: from, lt: to };
  const [client, posts, shoots, files, minutes, projects, paid, nextPosts, nextShoots] = await Promise.all([
    db.client.findUnique({ where: { id: clientId } }),
    db.contentPost.findMany({ where: { clientId, date: inMonth, status: "PUBLISHED" }, orderBy: { date: "asc" }, select: { id: true, title: true, platform: true, format: true, date: true } }),
    db.shootRequest.count({ where: { clientId, status: "CONFIRMED", start: inMonth } }),
    db.fileAsset.count({ where: { kind: "deliverable", createdAt: inMonth, OR: [{ clientId }, { project: { clientId } }] } }),
    db.timeLog.aggregate({ where: { date: inMonth, project: { clientId } }, _sum: { minutes: true } }),
    db.project.findMany({
      where: { clientId, status: { not: "CANCELLED" }, startDate: { lt: to }, OR: [{ status: { not: "DELIVERED" } }, { tasks: { some: { completedAt: inMonth } } }, { files: { some: { createdAt: inMonth } } }] },
      select: { id: true, title: true, side: true, stage: true, status: true }, orderBy: { startDate: "desc" },
    }),
    db.invoice.aggregate({ where: { clientId, status: "PAID", paidAt: inMonth }, _sum: { totalUsd: true } }),
    db.contentPost.count({ where: { clientId, date: { gte: to, lt: after } } }),
    db.shootRequest.count({ where: { clientId, status: "CONFIRMED", start: { gte: to, lt: after } } }),
  ]);
  return { client, from, posts, shoots, files, hours: Math.round(((minutes._sum.minutes ?? 0) / 60) * 10) / 10, projects, paid: paid._sum.totalUsd ?? 0, nextPosts, nextShoots };
}
