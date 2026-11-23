import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { getAdminT } from "@/lib/admin-i18n";
import { ROLE_LABEL } from "@/lib/constants";
import { dayKey } from "@/lib/shoots";
import { parseReportDay, startOfDay } from "@/lib/dayreport";

export const metadata = { title: "Check-ins" };

/** Owner and managers read the team's end-of-day check-ins, one day at a time. */
export default async function Reports({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  await requireAdmin();
  const L = await getAdminT();
  const { t } = L;
  const day = parseReportDay((await searchParams).day);
  const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  const prev = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1);
  const isToday = day.getTime() === startOfDay().getTime();
  const [team, reports, away] = await Promise.all([
    db.user.findMany({ where: { active: true, role: { notIn: ["CLIENT", "OWNER"] } }, orderBy: { name: "asc" } }),
    db.dayReport.findMany({ where: { day } }),
    db.timeOff.findMany({ where: { status: "OK", start: { lte: day }, end: { gte: day } }, select: { userId: true } }),
  ]);
  const byUser = new Map(reports.map((r) => [r.userId, r]));
  const off = new Set(away.map((a) => a.userId));
  const stuck = reports.filter((r) => r.blockers).length;
  return (
    <>
      <PageHead title={t("Check-ins")} sub={t("What each person did, what blocks them and what is next.")}>
        <div className="flex items-center gap-2">
          <Link href={`?day=${dayKey(prev)}`} className="btn-ghost btn-sm" aria-label={t("Day before")}>{L.dir === "rtl" ? "→" : "←"}</Link>
          <b className="min-w-36 text-center">{L.longDay(day)}</b>
          {!isToday && <Link href={`?day=${dayKey(next)}`} className="btn-ghost btn-sm" aria-label={t("Next day")}>{L.dir === "rtl" ? "←" : "→"}</Link>}
        </div>
      </PageHead>
      <p className="mb-4 text-sm text-ink-2">
        {t("{a} of {b} checked in", { a: reports.filter((r) => team.some((u) => u.id === r.userId)).length, b: team.length })}
        {stuck > 0 && <> · <span className="font-bold text-bad">{t("{n} stuck", { n: stuck })}</span></>}
      </p>
      <div className="grid gap-4 md:grid-cols-2" id="checkins">
        {team.map((u) => {
          const r = byUser.get(u.id);
          return (
            <article key={u.id} className={`card ${r?.blockers ? "border-s-4 border-s-bad" : ""}`}>
              <div className="card-title"><span>{u.name} <span className="text-xs font-semibold text-ink-2">· {u.jobTitle ?? t(ROLE_LABEL[u.role])}</span></span>
                {r ? <span className="text-xs font-semibold text-ink-2">{L.dateTime(r.updatedAt)}</span> : off.has(u.id) ? <span className="pill-y">{t("Day off")}</span> : <span className="pill bg-line text-ink-2">{t("No check-in yet")}</span>}
              </div>
              {r && (
                <dl className="grid gap-2 text-sm">
                  <div><dt className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("Done")}</dt><dd dir="auto" className="whitespace-pre-line">{r.done}</dd></div>
                  {r.blockers && <div><dt className="text-xs font-bold uppercase tracking-wide text-bad">{t("Stuck on")}</dt><dd dir="auto" className="whitespace-pre-line font-semibold">{r.blockers}</dd></div>}
                  {r.tomorrow && <div><dt className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("Next")}</dt><dd dir="auto" className="whitespace-pre-line">{r.tomorrow}</dd></div>}
                </dl>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
