import "server-only";
import { db } from "./db";
import { clientHealth } from "./health";

const DAY = 864e5;
const daysSince = (d: Date | null | undefined, now: Date) => (d ? Math.floor((now.getTime() - d.getTime()) / DAY) : null);

/** Health for every client (or one), keyed by client id. A handful of grouped queries, not one per client. */
export async function clientsHealth(only?: string, now = new Date()) {
  const where = only ? { id: only } : {};
  const clients = await db.client.findMany({
    where,
    select: {
      id: true, userId: true, createdAt: true,
      subscriptions: { where: { active: true }, select: { id: true } },
      projects: { where: { status: { notIn: ["DELIVERED", "CANCELLED"] } }, select: { id: true } },
      invoices: { where: { status: { in: ["SENT", "OVERDUE"] }, dueAt: { lt: now } }, select: { dueAt: true }, orderBy: { dueAt: "asc" }, take: 1 },
      contentPosts: { where: { status: "CLIENT_REVIEW" }, select: { date: true, createdAt: true } },
      reviews: { select: { rating: true }, orderBy: { createdAt: "desc" }, take: 1 },
      ideas: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 },
      shootRequests: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 },
      tickets: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  const userIds = clients.map((c) => c.userId).filter((x): x is string => !!x);
  const lastComments = userIds.length
    ? await db.comment.groupBy({ by: ["authorId"], where: { authorId: { in: userIds } }, _max: { createdAt: true } })
    : [];
  const lastComment = new Map(lastComments.map((r) => [r.authorId, r._max.createdAt]));
  const out = new Map<string, ReturnType<typeof clientHealth>>();
  for (const c of clients) {
    const touches = [c.userId ? lastComment.get(c.userId) : null, c.ideas[0]?.createdAt, c.shootRequests[0]?.createdAt, c.tickets[0]?.createdAt].filter((d): d is Date => !!d);
    const last = touches.length ? new Date(Math.max(...touches.map((d) => d.getTime()))) : null;
    // A brand-new client has not had time to go quiet.
    const quietDays = last ? daysSince(last, now) : (daysSince(c.createdAt, now) ?? 0) < 14 ? 0 : null;
    const oldestWait = c.contentPosts.length ? Math.min(...c.contentPosts.map((p) => p.createdAt.getTime())) : null;
    out.set(c.id, clientHealth({
      daysLate: c.invoices[0] ? daysSince(c.invoices[0].dueAt, now) ?? 0 : 0,
      quietDays,
      busy: c.subscriptions.length > 0 || c.projects.length > 0,
      waiting: c.contentPosts.length,
      waitingDays: oldestWait ? Math.floor((now.getTime() - oldestWait) / DAY) : 0,
      lastStars: c.reviews[0]?.rating ?? null,
    }));
  }
  return out;
}
