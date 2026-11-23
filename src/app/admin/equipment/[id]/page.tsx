import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { equipmentAction, serviceEquipment } from "@/app/actions/admin";
import { SERVICE_EVERY, serviceState } from "@/lib/gear-service";
import { isLate, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";

export const metadata = { title: "Equipment" };
const PILL = { AVAILABLE: ["pill-g", k("Available")], CHECKED_OUT: ["pill-y", k("Checked out")], REPAIR: ["pill-r", k("In repair")] } as const;

/** One item, made for the phone: scanning the QR label on the gear opens this page. */
export default async function Item({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff();
  const { id } = await params;
  const L = await getAdminT();
  const { t, dateTime, dir } = L;
  const e = await db.equipment.findUnique({ where: { id }, include: { holder: true, bookings: { where: { end: { gte: new Date() } }, include: { user: true }, orderBy: { start: "asc" }, take: 5 } } });
  if (!e) notFound();
  const now = new Date();
  const at = (h: number, addDays = 0) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays, h); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(h).padStart(2, "0")}:00`; };
  const mine = e.holderId === me.id;
  return (
    <>
      <Link href="/admin/equipment" className="text-sm font-bold text-teal-d hover:underline">{dir === "rtl" ? "→" : "←"} {t("Equipment")}</Link>
      <PageHead title={e.name} sub={[t(e.category), e.serial, ADMIN_ROLES.includes(me.role) ? usd(e.valueUsd) : null].filter(Boolean).join(" · ")}>
        <span className={PILL[e.status][0]}>{t(PILL[e.status][1])}</span>
      </PageHead>
      <div className="grid max-w-3xl gap-5">
        {e.status === "CHECKED_OUT" && (
          <div className="card">
            <p className="text-lg"><b>{e.holder?.name}</b> {t("has it.")}</p>
            {e.returnBy && <p className={isLate(e.returnBy) ? "font-bold text-bad" : "text-ink-2"}>{t("Back by {d}", { d: dateTime(e.returnBy) })}</p>}
          </div>
        )}
        {e.status === "AVAILABLE" ? (
          <form action={equipmentAction} className="card">
            <input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="out" /><input type="hidden" name="holderId" value={me.id} />
            <div className="card-title">{t("I take it")}</div>
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="label mt-0">{t("Bring it back by")}</legend>
              {[[at(20), t("Tonight 8 PM")], [at(12, 1), t("Tomorrow noon")], [at(20, 2), t("In 2 days")]].map(([v, l], i) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-line p-3 font-semibold has-[:checked]:border-orange has-[:checked]:bg-orange-l">
                  <input type="radio" name="returnBy" value={v} defaultChecked={i === 1} />{l}
                </label>
              ))}
            </fieldset>
            <div className="mt-4"><Submit className="btn-o w-full sm:w-auto">{t("Check out to me")}</Submit></div>
          </form>
        ) : (
          <div className="card flex flex-wrap gap-2">
            <form action={equipmentAction}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="in" /><Submit className="btn-t">{mine ? t("I brought it back") : t("Return")}</Submit></form>
          </div>
        )}
        {e.status !== "REPAIR" && (
          <form action={equipmentAction} className="card">
            <input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="repair" />
            <div className="card-title">{t("Something is wrong with it")}</div>
            <input name="notes" className="input" placeholder={t("What is broken? (for example: battery does not charge)")} aria-label={t("What is broken?")} />
            <div className="mt-3"><Submit className="btn-ghost btn-sm">{t("Needs repair")}</Submit></div>
          </form>
        )}
        {e.notes && <p className="text-sm text-ink-2">{e.notes}</p>}
        {(() => {
          const sv = serviceState(e, now);
          const admin = ADMIN_ROLES.includes(me.role);
          if (!admin && sv.level === "none") return null;
          return (
            <div className="card" id="service">
              <div className="card-title">{t("Regular check")}
                {sv.level === "due" ? <span className="pill-r">{t("Check due")}</span> : sv.level === "soon" ? <span className="pill-y">{t("Check in {n} days", { n: sv.daysLeft! })}</span> : sv.level === "ok" ? <span className="pill-g">{t("Next check {d}", { d: L.day(sv.due!) })}</span> : null}
              </div>
              <p className="text-sm text-ink-2">{e.lastService ? t("Last checked {d}", { d: L.day(e.lastService) }) : t("Not checked yet.")}</p>
              {admin && (
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <form action={serviceEquipment} className="flex items-end gap-2">
                    <input type="hidden" name="id" value={e.id} />
                    <label className="text-sm font-semibold">{t("Check it every")}
                      <select name="every" defaultValue={String(e.serviceEveryDays ?? 0)} className="input mt-1 py-1.5">
                        {SERVICE_EVERY.map((d) => <option key={d} value={d}>{d === 0 ? t("No regular check") : t("{n} days", { n: d })}</option>)}
                      </select>
                    </label>
                    <Submit className="btn-ghost btn-sm">{t("Save")}</Submit>
                  </form>
                  {sv.level !== "none" && <form action={serviceEquipment}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="done" /><Submit className="btn-t btn-sm">{t("Checked and cleaned today")}</Submit></form>}
                </div>
              )}
            </div>
          );
        })()}
        {e.bookings.length > 0 && (
          <div className="card">
            <div className="card-title">{t("Booked")}</div>
            <ul className="space-y-1 text-sm">{e.bookings.map((b) => <li key={b.id}><b>{b.user.name}</b> · <span className="num">{dateTime(b.start)} – {dateTime(b.end)}</span>{b.note ? ` · ${b.note}` : ""}</li>)}</ul>
          </div>
        )}
      </div>
    </>
  );
}
