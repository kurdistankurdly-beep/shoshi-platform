import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Kpi } from "@/components/app/Charts";
import { TaskCard } from "@/components/app/TaskCard";
import { refreshAutoGoals } from "@/lib/goals-auto";
import { DailyChecklist } from "@/components/app/DailyChecklist";
import { Submit } from "@/components/app/Submit";
import { logTime } from "@/app/actions/admin";
import { monthly, projectProfits } from "@/lib/finance";
import { DAILY_CHECKLIST, POST_STATUS_LABEL, POST_STATUS_PILL, ROLE_LABEL } from "@/lib/constants";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { clientsHealth } from "@/lib/health-data";
import { DayReportForm } from "@/components/app/DayReportForm";
import { startOfDay, suggestDone } from "@/lib/dayreport";
import { sendThanks } from "@/app/actions/kudos";
import { mostThanked } from "@/lib/kudos";

export default async function AdminHome() {
  const user = await requireStaff();
  const L = await getAdminT();
  const { t, hours } = L;
  const today = new Date(); today.setHours(23, 59, 59);
  const admin = ADMIN_ROLES.includes(user.role);
  const dayStart = startOfDay();
  const monthStart = new Date(dayStart.getFullYear(), dayStart.getMonth(), 1);
  const [thanks, monthThanks, mates] = await Promise.all([
    db.kudos.findMany({ include: { from: { select: { name: true } }, to: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.kudos.findMany({ where: { createdAt: { gte: monthStart } }, select: { toId: true }, orderBy: { createdAt: "asc" } }),
    db.user.findMany({ where: { active: true, role: { not: "CLIENT" }, id: { not: user.id } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const star = mostThanked(monthThanks);
  const starName = star ? (star.id === user.id ? user.name : mates.find((m) => m.id === star.id)?.name) : null;
  const [myTasks, held, myGoals, weekLogs, report, finished] = await Promise.all([
    db.task.findMany({ where: { assigneeId: user.id, status: { not: "DONE" } }, include: { project: true, assignee: true }, orderBy: [{ dueAt: "asc" }] }),
    db.equipment.findMany({ where: { holderId: user.id } }),
    refreshAutoGoals().then(() => db.goal.findMany({ where: { ownerId: user.id } })),
    db.timeLog.findMany({ where: { userId: user.id, date: { gte: new Date(Date.now() - 7 * 864e5) } } }),
    db.dayReport.findUnique({ where: { userId_day: { userId: user.id, day: dayStart } } }),
    db.task.findMany({ where: { assigneeId: user.id, status: "DONE", completedAt: { gte: dayStart } }, select: { title: true }, orderBy: { completedAt: "asc" } }),
  ]);
  const todayTasks = myTasks.filter((t) => !t.dueAt || t.dueAt <= today);
  const later = myTasks.filter((t) => t.dueAt && t.dueAt > today);

  let overview: React.ReactNode = null;
  if (admin) {
    const now = new Date();
    const startToday = new Date(now); startToday.setHours(0, 0, 0, 0);
    const in2 = new Date(startToday.getTime() + 3 * 864e5);
    const [rows, profits, overdue, newIdeas, newLeads, lateTasks, team, soon, deadlines, postsWaiting, postsAtRisk, lateGear, shootAsks, tickets, offAsks, followUps, health] = await Promise.all([
      monthly(2),
      projectProfits(),
      db.invoice.findMany({ where: { status: { in: ["OVERDUE", "SENT"] }, dueAt: { lt: new Date() } }, include: { client: true } }),
      db.idea.count({ where: { status: "NEW" } }),
      db.lead.count({ where: { stage: "NEW" } }),
      db.task.findMany({ where: { status: { not: "DONE" }, dueAt: { lt: new Date() } }, include: { assignee: true, project: true }, orderBy: { dueAt: "asc" } }),
      db.user.findMany({ where: { role: { notIn: ["CLIENT", "OWNER"] }, active: true }, include: { tasks: { where: { status: { not: "DONE" } } }, timeOff: { where: { status: "OK", start: { lte: startToday }, end: { gte: startToday } }, select: { id: true } } } }),
      db.task.findMany({ where: { status: { not: "DONE" }, dueAt: { gte: startToday, lt: in2 }, OR: [{ role: "VIDEOGRAPHER" }, { location: { not: null } }] }, include: { assignee: true, bookings: { include: { equipment: true } } }, orderBy: { dueAt: "asc" } }),
      db.project.findMany({ where: { status: { in: ["BRIEF", "IN_PROGRESS", "REVIEW"] }, dueDate: { gte: startToday, lt: in2 } }, include: { client: true }, orderBy: { dueDate: "asc" } }),
      db.contentPost.count({ where: { status: "CLIENT_REVIEW" } }),
      db.contentPost.findMany({ where: { status: { in: ["PLANNED", "IN_DESIGN"] }, date: { gte: now, lt: in2 } }, include: { client: true }, orderBy: { date: "asc" } }),
      db.equipment.findMany({ where: { status: "CHECKED_OUT", returnBy: { lt: now } }, include: { holder: true } }),
      db.shootRequest.count({ where: { status: "REQUESTED" } }),
      db.ticket.findMany({ where: { status: { not: "DONE" }, OR: [{ priority: { in: ["URGENT", "HIGH"] } }, { firstReplyAt: null }] }, include: { client: true }, orderBy: { createdAt: "asc" }, take: 5 }),
      db.timeOff.count({ where: { status: "ASKED", ...(user.role === "OWNER" ? {} : { userId: { not: user.id }, user: { role: { not: "MANAGER" } } }) } }),
      db.lead.count({ where: { stage: { notIn: ["WON", "LOST"] }, nextAt: { lt: new Date(startToday.getTime() + 864e5) } } }),
      clientsHealth(),
    ]);
    const riskIds = [...health.entries()].filter(([, h]) => h.level === "risk").map(([id]) => id);
    const riskClients = riskIds.length ? await db.client.findMany({ where: { id: { in: riskIds } }, select: { id: true, company: true } }) : [];
    const calls = await db.lead.findMany({ where: { callAt: { gte: now, lt: in2 }, stage: { notIn: ["WON", "LOST"] } }, orderBy: { callAt: "asc" }, select: { id: true, name: true, phone: true, callAt: true } });
    const nextPosts = await db.contentPost.findMany({ where: { status: { not: "PUBLISHED" }, date: { gte: startToday } }, include: { client: { select: { company: true } } }, orderBy: { date: "asc" }, take: 3 });
    const when = (d: Date) => `${d.toDateString() === now.toDateString() ? t("Today") : L.weekday(d)} ${L.time(d)}`;
    const [prev, cur] = rows;
    const over = profits.filter((p) => p.overBudget && p.status !== "DELIVERED");
    overview = (
      <>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label={t("Income this month")} value={usd(cur.income)} delta={prev.income ? t("{p}% vs last month", { p: `${cur.income >= prev.income ? "+" : ""}${Math.round((cur.income / prev.income - 1) * 100)}` }) : undefined} good={cur.income >= prev.income} />
          <Kpi label={t("Profit this month")} value={usd(cur.profit)} accent="border-t-yellow" delta={cur.income ? t("{p}% margin", { p: Math.round((cur.profit / cur.income) * 100) }) : undefined} good={cur.profit > 0} />
          <Kpi label={t("Money to collect")} value={usd(overdue.reduce((a, i) => a + i.totalUsd, 0))} accent="border-t-orange" delta={t("Late invoices: {n}", { n: overdue.length })} good={!overdue.length} />
          <Kpi label={t("New ideas and leads")} value={String(newIdeas + newLeads)} accent="border-t-ink" delta={t("{a} ideas, {b} leads", { a: newIdeas, b: newLeads })} good />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div className="card lg:col-span-2">
            <div className="card-title">{t("Next 3 days")} <Link href="/admin/calendar?who=all" className="text-xs font-bold text-orange">{t("Calendar")}</Link></div>
            {!soon.length && !deadlines.length && !calls.length ? <p className="text-sm text-ink-2">{t("No shoots or deadlines in the next 3 days.")}</p> : (
              <ul className="divide-y divide-line text-sm">
                {soon.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="pill-o">{t("Shoot")}</span><b className="num">{when(s.dueAt!)}</b><span>{s.title}</span>
                    <span className="text-ink-2">{[s.assignee?.name, s.location].filter(Boolean).join(" · ")}</span>
                    {s.bookings.length > 0 ? <span className="pill-g">{t("Gear booked: {n}", { n: s.bookings.length })}</span> : <Link href="/admin/equipment" className="pill-y">{t("No gear booked")}</Link>}
                  </li>
                ))}
                {calls.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="pill-t">{t("Call")}</span><b className="num">{when(c.callAt!)}</b>
                    <Link href="/admin/strategy" className="hover:text-orange">{c.name}</Link>
                    {c.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="text-ink-2 hover:text-teal-d" dir="ltr">{c.phone}</a>}
                  </li>
                ))}
                {deadlines.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="pill-k">{t("Deadline")}</span><b className="num">{when(p.dueDate!)}</b>
                    <Link href={`/admin/projects/${p.id}`} className="hover:text-orange">{p.code} {p.title}</Link><span className="text-ink-2">{p.client.company}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href="/admin/content" className="card block hover:border-teal">
            <div className="card-title">{t("Content plan")}</div>
            <div className="num text-4xl font-black">{postsWaiting}</div>
            <p className="text-sm text-ink-2">{t("posts waiting for the client's OK")}</p>
            {postsAtRisk.length > 0 && <p className="mt-2 text-sm font-semibold text-orange-d">{t("{n} due in 3 days and not ready", { n: postsAtRisk.length })}</p>}
            {nextPosts.length > 0 && (
              <ul className="mt-4 grid gap-2 border-t border-line pt-3 text-sm">
                {nextPosts.map((x) => (
                  <li key={x.id} className="flex min-w-0 items-center gap-2">
                    <b className="num shrink-0 whitespace-nowrap text-xs text-ink-2">{when(x.date)}</b>
                    <span className="min-w-0 flex-1 truncate"><b>{x.title}</b> <span className="text-ink-2">· {x.client.company}</span></span>
                    <span className={`${POST_STATUS_PILL[x.status]} shrink-0`}>{t(POST_STATUS_LABEL[x.status])}</span>
                  </li>
                ))}
              </ul>
            )}
          </Link>
          <div className="card">
            <div className="card-title">{t("Needs attention")}</div>
            <ul className="space-y-2 text-sm">
              {tickets.map((x) => <li key={x.id}><span className={x.priority === "URGENT" ? "pill-r me-2" : "pill-o me-2"}>{t("Support")}</span><Link className="font-semibold hover:text-orange" href={`/admin/support/${x.id}`}>{x.client.company}: {x.title}</Link></li>)}
              {riskClients.map((c) => <li key={c.id}><span className="pill-r me-2">{t("At risk")}</span><Link className="font-semibold hover:text-orange" href={`/admin/clients/${c.id}#health`}>{c.company}</Link> <span className="text-ink-2">{health.get(c.id)?.reasons.map((r) => t(r.key, r.vars)).join(" · ")}</span></li>)}
              {followUps > 0 && <li><span className="pill-o me-2">{t("Sales")}</span><Link className="font-semibold hover:text-orange" href="/admin/strategy#pipeline">{t("{n} leads to follow up today", { n: followUps })}</Link></li>}
              {offAsks > 0 && <li><span className="pill-y me-2">{t("Time off")}</span><Link className="font-semibold hover:text-orange" href="/admin/time-off#waiting">{t("{n} time-off requests waiting", { n: offAsks })}</Link></li>}
              {shootAsks > 0 && <li><span className="pill-o me-2">{t("Shoot asked")}</span><Link className="font-semibold hover:text-orange" href="/admin/calendar#shoot-requests">{t("{n} shoot requests waiting", { n: shootAsks })}</Link></li>}
              {over.map((p) => <li key={p.id}><span className="pill-r me-2">{t("Over budget")}</span><Link className="font-semibold hover:text-orange" href={`/admin/projects/${p.id}`}>{p.title}</Link> <span className="text-ink-2">{t("{a} of {b} h", { a: p.hoursUsed.toFixed(1), b: p.budgetHours })}</span></li>)}
              {overdue.map((i) => <li key={i.id}><span className="pill-r me-2">{t("Late payment")}</span>{i.client.company} · {usd(i.totalUsd)} · {t("due {d}", { d: L.day(i.dueAt) })}</li>)}
              {lateGear.map((e) => <li key={e.id}><span className="pill-r me-2">{t("Gear not back")}</span>{e.name} · {e.holder?.name}</li>)}
              {postsAtRisk.map((p) => <li key={p.id}><span className="pill-y me-2">{t("Post not ready")}</span><Link className="hover:text-orange" href={`/admin/content?client=${p.clientId}`}>{p.client.company}: {p.title}</Link> · {when(p.date)}</li>)}
              {lateTasks.slice(0, 5).map((x) => <li key={x.id}><span className="pill-o me-2">{t("Late task")}</span>{x.title} · {x.assignee?.name}</li>)}
              {!followUps && !offAsks && !shootAsks && !tickets.length && !over.length && !overdue.length && !lateTasks.length && !lateGear.length && !postsAtRisk.length && <li className="text-ink-2">{t("Nothing urgent. Good day.")}</li>}
            </ul>
          </div>
          <div className="card lg:col-span-2">
            <div className="card-title">{t("Team load")} <Link href="/admin/tasks?who=all" className="text-xs font-bold text-orange">{t("All tasks")}</Link></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {team.map((m) => {
                const late = m.tasks.filter((x) => x.dueAt && x.dueAt < new Date()).length;
                return (
                  <Link key={m.id} href={`/admin/tasks?who=${m.id}`} className="rounded-xl bg-panel p-3 hover:bg-grid">
                    <div className="flex justify-between gap-2 text-sm"><b>{m.name}{m.timeOff.length > 0 && <span className="pill-r ms-2">{t("Day off")}</span>}</b><span className="text-ink-2">{t(ROLE_LABEL[m.role])}</span></div>
                    <div className="bar mt-2"><i style={{ width: `${Math.min(100, m.tasks.length * 20)}%` }} /></div>
                    <div className="mt-1 text-xs text-ink-2">{t("{n} open tasks", { n: m.tasks.length })}{late ? <span className="font-bold text-bad"> · {t("{n} late", { n: late })}</span> : null}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
        <h2 className="mb-3 mt-8 text-xl font-black">{t("My tasks")}</h2>
      </>
    );
  }

  const checklist = (DAILY_CHECKLIST[user.role] ?? []).map((c) => t(c));
  const weekMin = weekLogs.reduce((a, l) => a + l.minutes, 0);
  return (
    <>
      <PageHead title={admin ? t("Overview") : t("Good day, {name}", { name: user.name })} sub={`${L.longDay(today)} · ${user.jobTitle ?? t(ROLE_LABEL[user.role])}`}>
        <Link href="/admin/tasks" className="btn-o btn-sm">{t("Open task board")}</Link>
      </PageHead>
      {overview}
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-3">
          {!admin && <h2 className="text-lg font-black">{t("Today")}</h2>}
          {todayTasks.length === 0 ? <Empty>{t("No tasks for today.")}</Empty> : todayTasks.map((x) => <TaskCard key={x.id} me={user} t={x} />)}
          {later.length > 0 && <h2 className="mt-3 text-lg font-black">{t("Coming up")}</h2>}
          {later.map((x) => <TaskCard key={x.id} me={user} t={x} />)}
          <div className="card mt-3 scroll-mt-24 target:ring-2 target:ring-orange" id="thanks">
            <div className="card-title">{t("Thank a teammate")} {star && starName && star.count > 1 && <span className="pill-y">★ {t("{name} this month", { name: starName })}</span>}</div>
            {thanks.length > 0 && (
              <ul className="mb-3 grid gap-2 text-sm">
                {thanks.map((x) => (
                  <li key={x.id} className={`rounded-xl p-2.5 ${x.toId === user.id ? "bg-yellow-l" : "bg-panel"}`} data-thanks={x.to.name}>
                    <b>{x.from.name}</b> <span className="text-ink-2">{L.dir === "rtl" ? "←" : "→"}</span> <b>{x.to.name}</b>
                    <span className="block text-ink-2">{x.body}</span>
                  </li>
                ))}
              </ul>
            )}
            <form action={sendThanks} className="grid gap-2">
              <select name="toId" className="input" aria-label={t("Who")} required defaultValue="">
                <option value="" disabled>{t("Who do you want to thank?")}</option>
                {mates.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <input name="body" className="input" maxLength={200} minLength={2} required placeholder={t("For what? (e.g. saved the shoot with the spare battery)")} aria-label={t("For what?")} />
              <Submit className="btn-o btn-sm justify-self-start">{t("Send thanks")}</Submit>
            </form>
          </div>
        </div>
        <div className="grid content-start gap-4">
          {checklist.length > 0 && <div className="card"><div className="card-title">{t("Daily checklist")}</div><DailyChecklist items={checklist} userId={user.id} allDone={t("All done for today. Nice work.")} progress={t("{a} of {b} done")} /></div>}
          {user.role !== "OWNER" && (
            <DayReportForm
              saved={!!report}
              init={{ done: report?.done ?? suggestDone(finished, weekLogs.filter((l) => l.date >= dayStart).reduce((a, l) => a + l.minutes, 0), t("h")), blockers: report?.blockers ?? "", tomorrow: report?.tomorrow ?? "" }}
              t={{ title: t("End of day check-in"), done: t("What I did today"), blockers: t("Stuck on anything?"), blockersPh: t("For example: waiting for the client's logo"), tomorrow: t("Tomorrow I will"), send: t("Send check-in"), update: t("Update"), sent: t("Sent") }}
            />
          )}
          <form action={logTime} className="card scroll-mt-24 target:ring-2 target:ring-orange" id="log-hours">
            <div className="card-title">{t("Log hours")} <span className="text-xs font-semibold text-ink-2">{t("{h} this week", { h: hours(weekMin) })}</span></div>
            <select name="taskId" className="input" aria-label={t("Task")}>
              <option value="">{t("General work")}</option>
              {myTasks.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
            <div className="mt-2 flex gap-2">
              <input name="hours" type="number" step="0.25" min="0.25" max="16" className="input" placeholder={t("Hours")} aria-label={t("Hours")} required />
              <Submit>{t("Log")}</Submit>
            </div>
            <p className="mt-2 text-xs text-ink-2">{t("Hours feed each project's real profit.")} {t("Or press ⏱ on a task: the time is logged when you stop.")}</p>
          </form>
          {held.length > 0 && (
            <div className="card">
              <div className="card-title">{t("Gear with you")}</div>
              {held.map((e) => <div key={e.id} className="flex justify-between py-1 text-sm"><span>{e.name}</span><span className="text-xs text-ink-2">{e.returnBy ? t("Return {d}", { d: L.dateTime(e.returnBy) }) : ""}</span></div>)}
            </div>
          )}
          {myGoals.length > 0 && (
            <div className="card">
              <div className="card-title">{t("My goals")}</div>
              {myGoals.map((g) => (
                <div key={g.id} className="py-1.5">
                  <div className="flex justify-between text-sm"><span>{g.title}</span><span className="num font-bold" dir="ltr">{g.unit === "$" ? `${usd(g.current)} / ${usd(g.target)}` : `${g.current}/${g.target}${g.unit === "%" ? "%" : ""}`}</span></div>
                  <div className="bar mt-1"><i style={{ width: `${Math.min(100, (g.current / g.target) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
