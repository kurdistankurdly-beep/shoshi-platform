import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";
import { answerShoot } from "@/app/actions/admin";
import { awayOn, spanDays } from "@/lib/timeoff";
import { isClosed } from "@/lib/shoots";

export const metadata = { title: "Calendar" };

type Kind = "shoot" | "request" | "task" | "deadline" | "post" | "gear" | "plan" | "away";
type Ev = { at: Date; kind: Kind; title: string; sub?: string; href: string; done?: boolean };

const KIND: Record<Kind, { label: string; cls: string; dot: string }> = {
  shoot: { label: k("Shoot"), cls: "bg-orange-d text-white", dot: "bg-orange" },
  request: { label: k("Shoot request"), cls: "border border-dashed border-orange bg-white text-orange-d", dot: "border border-dashed border-orange bg-white" },
  task: { label: k("Task"), cls: "bg-teal-l text-teal-d", dot: "bg-teal" },
  deadline: { label: k("Deadline"), cls: "bg-ink text-white", dot: "bg-ink" },
  post: { label: k("Post"), cls: "bg-yellow-l text-[#8a6a0a]", dot: "bg-yellow" },
  gear: { label: k("Gear booked"), cls: "bg-[#e6e9eb] text-ink-2", dot: "bg-[#9aa6ad]" },
  plan: { label: k("Campaign"), cls: "bg-good-l text-good", dot: "bg-good" },
  away: { label: k("Day off"), cls: "bg-bad-l text-[#8f2a17]", dot: "bg-bad" },
};
// Week starts on Saturday, as in Iraq and Kurdistan.
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default async function Calendar({ searchParams }: { searchParams: Promise<{ m?: string; who?: string }> }) {
  const me = await requireStaff();
  const L = await getAdminT();
  const { t } = L;
  const time = (d: Date) => (d.getHours() || d.getMinutes() ? L.time(d) : "");
  // Saturday 2000-01-01 starts the week row.
  const WEEK = Array.from({ length: 7 }, (_, i) => L.weekday(new Date(2000, 0, 1 + i)));
  const [prevA, nextA] = L.dir === "rtl" ? ["→", "←"] : ["←", "→"];
  const admin = ADMIN_ROLES.includes(me.role);
  const sp = await searchParams;
  const mine = sp.who ? sp.who === "me" : !admin;
  const now = new Date();
  const [y, m] = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m!.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0, 23, 59, 59);
  const range = { gte: first, lte: last };

  const [tasks, projects, posts, bookings, plans, requests, shooters, off] = await Promise.all([
    db.task.findMany({ where: { dueAt: range, ...(mine ? { assigneeId: me.id } : {}) }, include: { assignee: true, project: true } }),
    db.project.findMany({ where: { dueDate: range, status: { not: "CANCELLED" }, ...(mine ? { OR: [{ managerId: me.id }, { tasks: { some: { assigneeId: me.id } } }] } : {}) }, include: { client: true } }),
    db.contentPost.findMany({ where: { date: range, ...(mine ? { assigneeId: me.id } : {}) }, include: { client: true } }),
    db.equipmentBooking.findMany({ where: { start: { lte: last }, end: { gte: first }, ...(mine ? { userId: me.id } : {}) }, include: { equipment: true, user: true } }),
    admin && !mine ? db.planItem.findMany({ where: { date: range } }) : [],
    admin ? db.shootRequest.findMany({ where: { status: "REQUESTED" }, include: { client: true, project: true }, orderBy: { start: "asc" } }) : [],
    admin ? db.user.findMany({ where: { active: true, role: { in: ["VIDEOGRAPHER", "MANAGER", "OWNER"] } }, orderBy: [{ role: "desc" }, { name: "asc" }] }) : [],
    // Approved days off this month, plus any that touch a waiting shoot request (to warn when confirming).
    db.timeOff.findMany({ where: { status: "OK", start: { lte: new Date(Math.max(last.getTime(), now.getTime() + 40 * 864e5)) }, end: { gte: new Date(Math.min(first.getTime(), now.getTime()) - 864e5) } }, include: { user: true } }),
  ]);
  const offFor = (userId: string) => off.filter((x) => x.userId === userId);

  const events: Ev[] = [
    ...tasks.map((t) => ({
      at: t.dueAt!, kind: (t.role === "VIDEOGRAPHER" || t.location ? "shoot" : "task") as Kind, title: t.title, done: t.status === "DONE",
      sub: [t.assignee?.name, t.location].filter(Boolean).join(" · "), href: t.projectId ? `/admin/projects/${t.projectId}` : "/admin/tasks",
    })),
    ...projects.map((p) => ({ at: p.dueDate!, kind: "deadline" as Kind, title: `${p.code} ${p.title}`, sub: p.client.company, href: `/admin/projects/${p.id}`, done: p.status === "DELIVERED" })),
    ...posts.map((p) => ({ at: p.date, kind: "post" as Kind, title: p.title, sub: `${p.client.company} · ${p.platform}`, href: `/admin/content?client=${p.clientId}`, done: p.status === "PUBLISHED" })),
    ...bookings.map((b) => ({ at: b.start < first ? first : b.start, kind: "gear" as Kind, title: b.equipment.name, sub: `${b.user.name}${b.note ? ` · ${b.note}` : ""}`, href: "/admin/equipment" })),
    ...plans.map((p) => ({ at: p.date!, kind: "plan" as Kind, title: p.title, sub: p.kind, href: "/admin/strategy", done: p.done })),
    ...requests.filter((r) => r.start >= first && r.start <= last).map((r) => ({ at: r.start, kind: "request" as Kind, title: r.client.company, sub: r.location, href: "#shoot-requests" })),
    ...off.filter((x) => !mine || x.userId === me.id).flatMap((x) => spanDays(x.start, x.end).filter((d) => d >= first && d <= last && !isClosed(d)).map((d) => ({ at: d, kind: "away" as Kind, title: x.user.name, sub: x.note ?? undefined, href: "/admin/time-off" }))),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  const byDay = new Map<string, Ev[]>();
  for (const e of events) byDay.set(key(e.at), [...(byDay.get(key(e.at)) ?? []), e]);

  const lead = (first.getDay() + 1) % 7; // empty cells before day 1 (Saturday-first)
  const days = last.getDate();
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => (i < lead || i >= lead + days ? null : new Date(y, m - 1, i - lead + 1)));
  const mm = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const q = (over: Record<string, string>) => `?${new URLSearchParams({ m: mm(first), who: mine ? "me" : "all", ...over })}`;
  const today = key(now);

  const chip = (e: Ev, i: number) => (
    <Link key={i} href={e.href} title={`${t(KIND[e.kind].label)}: ${e.title}${e.sub ? ` (${e.sub})` : ""}`} className={`block truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${KIND[e.kind].cls} ${e.done ? "line-through opacity-60" : ""}`}>
      {time(e.at) && <span className="num me-1 opacity-80">{time(e.at)}</span>}{e.title}
    </Link>
  );

  return (
    <>
      <PageHead title={t("Calendar")} sub={t("Shoots, deadlines, posts and gear, day by day.")}>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-0.5 text-sm font-bold">
          <Link href={q({ who: "me" })} className={`rounded-full px-3 py-1 ${mine ? "bg-ink text-white" : ""}`}>{t("Only mine")}</Link>
          <Link href={q({ who: "all" })} className={`rounded-full px-3 py-1 ${!mine ? "bg-ink text-white" : ""}`}>{t("Everyone")}</Link>
        </div>
      </PageHead>

      {requests.length > 0 && (
        <section id="shoot-requests" className="card mb-5 border-s-4 border-s-orange">
          <div className="card-title">{t("Shoot requests")} <span className="pill-o">{requests.length}</span></div>
          <p className="-mt-2 mb-3 text-sm text-ink-2">{t("Clients asked for these days. Confirming makes a task for the videographer.")}</p>
          <ul className="divide-y divide-line">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-56 flex-1 text-sm">
                  <b>{r.client.company}</b> · <span className="num">{L.weekday(r.start)} {L.day(r.start)} {L.time(r.start)}</span> · {t("{n} h", { n: r.hours })}
                  <span className="block text-ink-2">{r.location}{r.project ? ` · ${r.project.title}` : ""}</span>
                  {r.note && <span className="block whitespace-pre-line text-ink-2">{r.note}</span>}
                </div>
                <form action={answerShoot} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="act" value="confirm" />
                  <select name="assigneeId" className="input w-44 py-1.5" aria-label={t("Who shoots?")}>
                    {shooters.map((u) => <option key={u.id} value={u.id}>{u.name}{awayOn(offFor(u.id), r.start) ? ` · ${t("Day off")}` : ""}</option>)}
                  </select>
                  <button className="btn-o btn-sm">{t("Confirm")}</button>
                </form>
                <form action={answerShoot} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="act" value="decline" />
                  <input name="reason" className="input w-40 py-1.5" placeholder={t("Reason (optional)")} aria-label={t("Reason (optional)")} />
                  <button className="btn-ghost btn-sm">{t("Decline")}</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={q({ m: mm(new Date(y, m - 2, 1)) })} className="btn-ghost btn-sm" aria-label={t("Previous month")}>{prevA}</Link>
        <h2 className="min-w-44 text-center text-xl font-black">{L.month(first)}</h2>
        <Link href={q({ m: mm(new Date(y, m, 1)) })} className="btn-ghost btn-sm" aria-label={t("Next month")}>{nextA}</Link>
        <Link href={q({ m: mm(now) })} className="btn-k btn-sm">{t("Today")}</Link>
        <div className="ms-auto flex flex-wrap gap-3 text-xs font-semibold text-ink-2">
          {(Object.keys(KIND) as Kind[]).filter((k) => k !== "plan" || admin).map((k) => <span key={k} className="flex items-center gap-1"><i className={`h-2.5 w-2.5 rounded-sm ${KIND[k].dot}`} />{t(KIND[k].label)}</span>)}
        </div>
      </div>

      {/* Month grid (tablet and desktop) */}
      <div className="card hidden overflow-hidden p-0 md:block">
        <div className="grid grid-cols-7 border-b border-line bg-panel text-center text-xs font-bold uppercase tracking-wide text-ink-2">
          {WEEK.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const list = d ? byDay.get(key(d)) ?? [] : [];
            const isToday = d && key(d) === today;
            const weekend = i % 7 === 6;
            return (
              <div key={i} className={`min-h-28 border-b border-e border-line p-1.5 ${!d ? "bg-panel/60" : weekend ? "bg-panel/40" : ""}`}>
                {d && (
                  <>
                    <div className={`num mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${isToday ? "bg-orange text-white" : "text-ink-2"}`}>{d.getDate()}</div>
                    <div className="space-y-0.5">
                      {list.slice(0, 4).map(chip)}
                      {list.length > 4 && <span className="block px-1 text-[11px] font-semibold text-ink-2">{t("+{n} more", { n: list.length - 4 })}</span>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Agenda list (phone) */}
      <div className="space-y-3 md:hidden">
        {[...byDay.entries()].map(([k, list]) => {
          const d = list[0].at;
          return (
            <section key={k} className={`card ${k === today ? "border-orange" : ""}`}>
              <div className="card-title">{L.longDay(d)}{k === today && <span className="pill-o">{t("Today")}</span>}</div>
              <ul className="space-y-2">
                {list.map((e, i) => (
                  <li key={i}>
                    <Link href={e.href} className="flex items-start gap-2.5">
                      <i className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${KIND[e.kind].dot}`} />
                      <span className="min-w-0">
                        <b className={`block ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</b>
                        <span className="block text-xs text-ink-2">{[t(KIND[e.kind].label), time(e.at), e.sub].filter(Boolean).join(" · ")}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {!events.length && <p className="rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-ink-2">{t("Nothing this month.")}</p>}
      </div>
    </>
  );
}
