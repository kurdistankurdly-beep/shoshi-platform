import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { cancelBooking, createEquipment, equipmentAction } from "@/app/actions/admin";
import { BookingForm } from "./BookingForm";
import { isLate, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";
import { serviceState } from "@/lib/gear-service";

export const metadata = { title: "Equipment" };
const PILL = { AVAILABLE: ["pill-g", k("Available")], CHECKED_OUT: ["pill-y", k("Checked out")], REPAIR: ["pill-r", k("In repair")] } as const;
const CATS = [k("camera"), k("lens"), k("light"), k("audio"), k("drone"), k("computer"), k("other")];

export default async function Equipment() {
  const user = await requireStaff();
  const L = await getAdminT();
  const { t, dateTime } = L;
  const admin = ADMIN_ROLES.includes(user.role);
  const now = new Date();
  const [items, staff, bookings, shoots] = await Promise.all([
    db.equipment.findMany({ include: { holder: true }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
    db.user.findMany({ where: { role: { not: "CLIENT" }, active: true }, orderBy: { name: "asc" } }),
    db.equipmentBooking.findMany({ where: { end: { gte: now } }, include: { equipment: true, user: true, task: true }, orderBy: { start: "asc" } }),
    db.task.findMany({ where: { dueAt: { gte: now }, status: { not: "DONE" }, OR: [{ role: "VIDEOGRAPHER" }, { location: { not: null } }] }, orderBy: { dueAt: "asc" }, take: 20 }),
  ]);
  const nextOf = (id: string) => bookings.find((b) => b.equipmentId === id);
  const total = items.reduce((a, e) => a + e.valueUsd, 0);
  const careDue = items.filter((e) => serviceState(e, now).level === "due").length;
  return (
    <>
      <PageHead title={t("Equipment")} sub={t("{n} items · {v} total value · {a} available now", { n: items.length, v: usd(total), a: items.filter((e) => e.status === "AVAILABLE").length })}>
        {careDue > 0 && <span className="pill-r">{t("{n} due for a check", { n: careDue })}</span>}
        {admin && <Link href="/admin/equipment/labels" className="btn-ghost btn-sm">{t("Print QR labels")}</Link>}
      </PageHead>
      <div className="grid gap-5 lg:grid-cols-[3fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>{t("Item")}</th><th>{t("Type")}</th><th>{t("Status")}</th><th>{t("With")}</th><th></th></tr></thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <td><Link href={`/admin/equipment/${e.id}`} className="font-bold hover:text-orange">{e.name}</Link>{e.notes && <span className="block text-xs text-ink-2">{e.notes}</span>}{admin && <span className="block text-xs text-ink-2">{usd(e.valueUsd)}</span>}{(() => { const sv = serviceState(e, now); return sv.level === "due" ? <span className="pill-r mt-1" data-service="due">{t("Check due")}</span> : sv.level === "soon" ? <span className="pill-y mt-1" data-service="soon">{t("Check in {n} days", { n: sv.daysLeft! })}</span> : null; })()}</td>
                  <td className="capitalize">{t(e.category)}</td>
                  <td><span className={PILL[e.status][0]}>{t(PILL[e.status][1])}</span></td>
                  <td>{e.holder?.name ?? "—"}{nextOf(e.id) && <span className="block text-xs text-teal-d">{t("Booked {d}", { d: dateTime(nextOf(e.id)!.start) })}</span>}{e.returnBy && <span className={`block text-xs ${isLate(e.returnBy) ? "font-bold text-bad" : "text-ink-2"}`}>{t("Back by {d}", { d: dateTime(e.returnBy) })}</span>}</td>
                  <td>
                    {e.status === "AVAILABLE" ? (
                      <form action={equipmentAction} className="flex flex-wrap gap-1">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="out" />
                        <select name="holderId" defaultValue={user.id} className="input w-auto px-2 py-1 text-xs" aria-label={t("Who takes it")}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                        <input name="returnBy" type="datetime-local" className="input w-auto px-2 py-1 text-xs" aria-label={t("Return by")} />
                        <Submit className="btn-d btn-sm">{t("Check out")}</Submit>
                      </form>
                    ) : (
                      <div className="flex gap-1">
                        <form action={equipmentAction}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="in" /><Submit className="btn-t btn-sm">{t("Return")}</Submit></form>
                        {e.status !== "REPAIR" && <form action={equipmentAction}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="repair" /><Submit className="btn-ghost btn-sm">{t("Needs repair")}</Submit></form>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-5">
        <BookingForm
          me={user.id}
          items={items.map((e) => ({ id: e.id, name: e.name, category: t(e.category) }))}
          staff={staff.map((s) => ({ id: s.id, name: s.name }))}
          shoots={shoots.map((s) => ({ id: s.id, name: s.title, start: dateTime(s.dueAt) }))}
          text={{ title: t("Book gear for a shoot"), from: t("From"), to: t("To"), forWho: t("For who"), forName: t("For {name}"), shoot: t("Shoot"), linkShoot: t("Link to a shoot (optional)"), note: t("Note (where, what for)"), checking: t("Checking…"), book: t("Book") }}
        />
        {admin && (
          <form action={createEquipment} className="card self-start">
            <div className="card-title">{t("Add equipment")}</div>
            <input name="name" className="input" placeholder={t("Name")} aria-label={t("Name")} required />
            <select name="category" className="input mt-2" aria-label={t("Type")}>{CATS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
            <input name="serial" className="input mt-2" placeholder={t("Serial number")} aria-label={t("Serial number")} />
            <input name="valueUsd" type="number" className="input mt-2" placeholder={t("Value USD")} aria-label={t("Value USD")} />
            <div className="mt-3"><Submit>{t("Add")}</Submit></div>
          </form>
        )}
        </div>
      </div>
      <h2 className="mb-3 mt-8 text-lg font-black">{t("Upcoming bookings")}</h2>
      <div className="card overflow-x-auto">
        {bookings.length === 0 ? <p className="text-sm text-ink-2">{t("No gear booked yet.")}</p> : (
          <table className="tbl">
            <thead><tr><th>{t("When")}</th><th>{t("Item")}</th><th>{t("For")}</th><th>{t("Note")}</th><th></th></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap">{dateTime(b.start)} {L.dir === "rtl" ? "←" : "→"} {dateTime(b.end)}</td>
                  <td><b>{b.equipment.name}</b></td>
                  <td>{b.user.name}</td>
                  <td className="text-ink-2">{b.task?.title ?? b.note ?? ""}</td>
                  <td>{(b.userId === user.id || admin) && <form action={cancelBooking}><input type="hidden" name="id" value={b.id} /><button className="text-xs text-ink-2 hover:text-bad">{t("Cancel")}</button></form>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
