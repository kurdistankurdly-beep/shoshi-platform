import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { getAdminT } from "@/lib/admin-i18n";
import { ROLE_LABEL } from "@/lib/constants";
import { dayKey } from "@/lib/shoots";
import { TIME_OFF_KINDS, TIME_OFF_LABEL, TIME_OFF_STATUS, workDays } from "@/lib/timeoff";
import { answerTimeOff, cancelTimeOff } from "@/app/actions/timeoff";
import { AskForm } from "./AskForm";

export const metadata = { title: "Time off" };

export default async function TimeOffPage() {
  const me = await requireStaff();
  const L = await getAdminT();
  const { t } = L;
  const admin = ADMIN_ROLES.includes(me.role);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const in60 = new Date(today.getTime() + 60 * 864e5);

  const [mine, waiting, away] = await Promise.all([
    db.timeOff.findMany({ where: { userId: me.id, end: { gte: new Date(today.getTime() - 90 * 864e5) } }, orderBy: { start: "desc" } }),
    admin ? // Managers answer the team; only the owner answers a manager.
    db.timeOff.findMany({ where: { status: "ASKED", ...(me.role === "OWNER" ? {} : { userId: { not: me.id }, user: { role: { not: "MANAGER" } } }) }, include: { user: true }, orderBy: { start: "asc" } }) : [],
    db.timeOff.findMany({ where: { status: "OK", end: { gte: today }, start: { lte: in60 } }, include: { user: true }, orderBy: { start: "asc" } }),
  ]);
  const span = (x: { start: Date; end: Date }) => (dayKey(x.start) === dayKey(x.end) ? L.longDay(x.start) : `${L.day(x.start)} – ${L.day(x.end)}`);
  const days = (x: { start: Date; end: Date }) => { const n = workDays(x.start, x.end); return n === 1 ? t("1 work day") : t("{n} work days", { n }); };

  return (
    <>
      <PageHead title={t("Time off")} sub={t("Ask for days off. Approved days show on the calendar, and clients cannot book a shoot when no videographer is free.")} />

      {waiting.length > 0 && (
        <section className="card mb-5 border-s-4 border-s-yellow" id="waiting">
          <div className="card-title">{t("Waiting for your answer")} <span className="pill-y">{waiting.length}</span></div>
          <ul className="divide-y divide-line">
            {waiting.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-56 flex-1 text-sm">
                  <b>{x.user.name}</b> <span className="text-ink-2">· {t(ROLE_LABEL[x.user.role])}</span>
                  <span className="block"><span className="num">{span(x)}</span> · {days(x)} · {t(TIME_OFF_LABEL[x.kind] ?? x.kind)}</span>
                  {x.note && <span dir="auto" className="block text-ink-2">{x.note}</span>}
                </div>
                <form action={answerTimeOff}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="act" value="ok" /><Submit className="btn-o btn-sm">{t("Approve")}</Submit></form>
                <form action={answerTimeOff} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={x.id} /><input type="hidden" name="act" value="no" />
                  <input name="answer" className="input w-40 py-1.5" placeholder={t("Reason (optional)")} aria-label={t("Reason (optional)")} />
                  <Submit className="btn-ghost btn-sm">{t("Decline")}</Submit>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <AskForm
          min={dayKey(today)}
          kinds={TIME_OFF_KINDS.map((v) => ({ value: v, label: t(TIME_OFF_LABEL[v]) }))}
          t={{ title: t("Ask for days off"), from: t("First day"), to: t("Last day"), kind: t("Type"), note: t("Note (optional)"), notePh: t("For example: family wedding in Duhok"), send: t("Send"), hint: t("One day only? Leave the last day empty. Fridays do not count.") }}
        />
        <div className="grid content-start gap-5">
          <section className="card">
            <div className="card-title">{t("Who is away")} <span className="text-xs font-semibold text-ink-2">{t("Next 60 days")}</span></div>
            {!away.length ? <p className="text-sm text-ink-2">{t("Everyone is in. No approved days off.")}</p> : (
              <ul className="divide-y divide-line text-sm">
                {away.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2">
                    <b>{x.user.name}</b><span className="num">{span(x)}</span><span className="text-ink-2">· {days(x)} · {t(TIME_OFF_LABEL[x.kind] ?? x.kind)}</span>
                    {x.start <= new Date() && <span className="pill-o">{t("Away today")}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card">
            <div className="card-title">{t("My requests")}</div>
            {!mine.length ? <p className="text-sm text-ink-2">{t("You have not asked for any days off yet.")}</p> : (
              <ul className="divide-y divide-line text-sm">
                {mine.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="num font-semibold">{span(x)}</span><span className="text-ink-2">· {days(x)} · {t(TIME_OFF_LABEL[x.kind] ?? x.kind)}</span>
                    <span className={TIME_OFF_STATUS[x.status]?.pill}>{t(TIME_OFF_STATUS[x.status]?.label ?? x.status)}</span>
                    {x.answer && <span dir="auto" className="w-full text-ink-2">{x.answer}</span>}
                    {x.status !== "NO" && x.start >= today && (
                      <form action={cancelTimeOff} className="ms-auto"><input type="hidden" name="id" value={x.id} /><button className="text-xs font-bold text-orange-d hover:underline">{t("Cancel")}</button></form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
