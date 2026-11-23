import { db } from "@/lib/db";
import { ADMIN_ROLES } from "@/lib/auth";
import { icsCalendar, type IcsEvent } from "@/lib/ics";
import { ADMIN_AR, ADMIN_KU, k, translate } from "@/lib/admin-dict";

export const dynamic = "force-dynamic";

/**
 * A private calendar feed for one team member (their secret link from My profile): their open tasks
 * with a date, approved days off, and for owner and managers the confirmed client shoots.
 * Phones refresh it on their own (about every hour).
 */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const me = token.length >= 20 ? await db.user.findFirst({ where: { calToken: token, active: true, role: { not: "CLIENT" } } }) : null;
  if (!me) return new Response("Not found", { status: 404 });
  const base = process.env.SITE_URL ?? "";
  const from = new Date(Date.now() - 14 * 864e5), to = new Date(Date.now() + 90 * 864e5);
  const admin = ADMIN_ROLES.includes(me.role);
  const tr = (key: string, vars?: Record<string, string>) => translate(me.lang === "ku" ? ADMIN_KU : me.lang === "ar" ? ADMIN_AR : null, key, vars);
  const [tasks, off, shoots] = await Promise.all([
    db.task.findMany({ where: { assigneeId: me.id, status: { not: "DONE" }, dueAt: { gte: from, lte: to } }, include: { project: { select: { title: true } } } }),
    db.timeOff.findMany({ where: { status: "OK", end: { gte: from }, start: { lte: to }, ...(admin ? {} : { userId: me.id }) }, include: { user: { select: { name: true } } } }),
    admin ? db.shootRequest.findMany({ where: { status: "CONFIRMED", start: { gte: from, lte: to } }, include: { client: { select: { company: true } } } }) : [],
  ]);
  const events: IcsEvent[] = [
    // A shoot (a task with a place) blocks two hours from its time; other tasks are a short reminder at the due time.
    ...tasks.map((t) => ({
      uid: `task-${t.id}`, title: t.title, start: t.location ? t.dueAt! : new Date(t.dueAt!.getTime() - 30 * 60_000), end: t.location ? new Date(t.dueAt!.getTime() + 2 * 3600_000) : t.dueAt!,
      location: t.location, description: t.project?.title ?? t.details, url: base ? `${base}/admin/tasks` : undefined,
    })),
    ...off.map((o) => ({ uid: `off-${o.id}`, title: o.userId === me.id ? tr(k("Day off")) : tr(k("{name}: day off"), { name: o.user.name }), start: o.start, end: o.end, allDay: true })),
    ...shoots.filter((s) => !s.taskId || !tasks.some((t) => t.id === s.taskId)).map((s) => ({
      uid: `shoot-${s.id}`, title: tr(k("Shoot: {client}"), { client: s.client.company }), start: s.start, end: new Date(s.start.getTime() + s.hours * 3600_000), location: s.location, description: s.note,
    })),
  ];
  return new Response(icsCalendar(`Shoshi · ${me.name}`, events), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300", "Content-Disposition": 'inline; filename="shoshi.ics"' },
  });
}
