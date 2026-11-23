import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";
import { bookableDays, dayKey, dayStatus, SHOOT_HOURS } from "@/lib/shoots";
import { shootLoad } from "@/lib/shoot-load";
import { cancelShoot } from "@/app/actions/portal";
import { ShootForm, type ShootDay } from "./ShootForm";
import { ShootPrep } from "./ShootPrep";

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const PILL: Record<string, string> = { REQUESTED: "pill-y", CONFIRMED: "pill-g", DECLINED: "pill-k" };

export default async function Shoots() {
  const user = await requireClient();
  const { p, locale } = await getPortalDict();
  const x = p.shoot;
  const days = bookableDays(new Date());
  const { load, capacity, away } = await shootLoad(days[0], new Date(days[days.length - 1].getTime() + 864e5));
  const [mine, projects] = await Promise.all([
    db.shootRequest.findMany({ where: { clientId: user.client.id }, orderBy: { start: "desc" }, take: 30, include: { project: true, task: { include: { assignee: true } } } }),
    db.project.findMany({ where: { clientId: user.client.id, status: { in: ["BRIEF", "IN_PROGRESS"] }, side: { not: "DEV" } }, select: { id: true, title: true }, orderBy: { createdAt: "desc" } }),
  ]);
  const cells: ShootDay[] = days.map((d, i) => ({
    value: dayKey(d),
    wd: dateIn(locale, d, { weekday: "short" }),
    d: String(d.getDate()),
    m: i === 0 || d.getDate() === 1 ? dateIn(locale, d, { month: "short" }) : undefined,
    status: dayStatus(d, load.get(dayKey(d)) ?? 0, capacity, away.get(dayKey(d)) ?? 0),
  }));
  const hours = SHOOT_HOURS.map((h) => ({ value: String(h), label: `${String(h).padStart(2, "0")}:00` }));
  const now = new Date();
  const nextConfirmed = mine.filter((r) => r.status === "CONFIRMED" && r.start >= now).sort((a, b) => a.start.getTime() - b.start.getTime())[0];
  // Saturday-first week, as in Iraq and Kurdistan (1 Jan 2000 was a Saturday).
  const week = Array.from({ length: 7 }, (_, i) => dateIn(locale, new Date(2000, 0, 1 + i), { weekday: "short" }));
  return (
    <>
      <PageHead title={x.title} sub={x.sub} />
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <ShootForm t={x} days={cells} week={week} lead={(days[0].getDay() + 1) % 7} hours={hours} projects={projects} />
        <div className="grid content-start gap-3">
          <h2 className="text-lg font-black">{x.mine}</h2>
          {mine.length === 0 && <Empty>{x.empty}</Empty>}
          {mine.map((r) => (
            <div key={r.id} className={`card border-s-4 ${r.status === "CONFIRMED" ? "border-s-good" : r.status === "DECLINED" ? "border-s-line" : "border-s-yellow"} ${r.start < now ? "opacity-60" : ""}`}>
              <div className="card-title">
                <span>{dateIn(locale, r.start, { weekday: "long", day: "numeric", month: "long" })} · <span className="num">{hhmm(r.start)}</span></span>
                <span className={PILL[r.status]}>{x.status[r.status as keyof typeof x.status]}</span>
              </div>
              <p className="text-sm">{r.location} · <span className="num">{r.hours}</span> {x.hoursUnit}{r.project ? ` · ${r.project.title}` : ""}</p>
              {r.task?.assignee && <p className="mt-1 text-sm text-ink-2">📷 {r.task.assignee.name}</p>}
              {r.note && <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{r.note}</p>}
              {r.status === "CONFIRMED" && r.start >= now && <div id={r.id === nextConfirmed?.id ? "prep" : undefined}><ShootPrep id={r.id} t={x.prep} /></div>}
              {r.status === "REQUESTED" && (
                <form action={cancelShoot} className="mt-2"><input type="hidden" name="id" value={r.id} /><button className="btn-ghost btn-sm">{x.cancel}</button></form>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
