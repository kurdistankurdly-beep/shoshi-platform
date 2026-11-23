import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { cancelBooking, createEquipment, equipmentAction } from "@/app/actions/admin";
import { BookingForm } from "./BookingForm";
import { dateTime, isLate, usd } from "@/lib/format";

export const metadata = { title: "Equipment" };
const PILL = { AVAILABLE: ["pill-g", "Available"], CHECKED_OUT: ["pill-y", "Checked out"], REPAIR: ["pill-r", "In repair"] } as const;

export default async function Equipment() {
  const user = await requireStaff();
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
  return (
    <>
      <PageHead title="Equipment" sub={`${items.length} items · ${usd(total)} total value · ${items.filter((e) => e.status === "AVAILABLE").length} available now`} />
      <div className="grid gap-5 lg:grid-cols-[3fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Item</th><th>Type</th><th>Status</th><th>With</th><th></th></tr></thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <td><b>{e.name}</b>{e.notes && <span className="block text-xs text-ink-2">{e.notes}</span>}{admin && <span className="block text-xs text-ink-2">{usd(e.valueUsd)}</span>}</td>
                  <td className="capitalize">{e.category}</td>
                  <td><span className={PILL[e.status][0]}>{PILL[e.status][1]}</span></td>
                  <td>{e.holder?.name ?? "—"}{nextOf(e.id) && <span className="block text-xs text-teal-d">Booked {dateTime(nextOf(e.id)!.start)}</span>}{e.returnBy && <span className={`block text-xs ${isLate(e.returnBy) ? "font-bold text-bad" : "text-ink-2"}`}>Back by {dateTime(e.returnBy)}</span>}</td>
                  <td>
                    {e.status === "AVAILABLE" ? (
                      <form action={equipmentAction} className="flex flex-wrap gap-1">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="out" />
                        <select name="holderId" defaultValue={user.id} className="input w-auto px-2 py-1 text-xs" aria-label="Who takes it">{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                        <input name="returnBy" type="datetime-local" className="input w-auto px-2 py-1 text-xs" aria-label="Return by" />
                        <Submit className="btn-d btn-sm">Check out</Submit>
                      </form>
                    ) : (
                      <div className="flex gap-1">
                        <form action={equipmentAction}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="in" /><Submit className="btn-t btn-sm">Return</Submit></form>
                        {e.status !== "REPAIR" && <form action={equipmentAction}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="act" value="repair" /><Submit className="btn-ghost btn-sm">Needs repair</Submit></form>}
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
          items={items.map((e) => ({ id: e.id, name: e.name, category: e.category }))}
          staff={staff.map((s) => ({ id: s.id, name: s.name }))}
          shoots={shoots.map((t) => ({ id: t.id, name: t.title, start: dateTime(t.dueAt) }))}
        />
        {admin && (
          <form action={createEquipment} className="card self-start">
            <div className="card-title">Add equipment</div>
            <input name="name" className="input" placeholder="Name" aria-label="Name" required />
            <select name="category" className="input mt-2" aria-label="Type">{["camera", "lens", "light", "audio", "drone", "computer", "other"].map((c) => <option key={c}>{c}</option>)}</select>
            <input name="serial" className="input mt-2" placeholder="Serial number" aria-label="Serial" />
            <input name="valueUsd" type="number" className="input mt-2" placeholder="Value USD" aria-label="Value" />
            <div className="mt-3"><Submit>Add</Submit></div>
          </form>
        )}
        </div>
      </div>
      <h2 className="mb-3 mt-8 text-lg font-black">Upcoming bookings</h2>
      <div className="card overflow-x-auto">
        {bookings.length === 0 ? <p className="text-sm text-ink-2">No gear booked yet.</p> : (
          <table className="tbl">
            <thead><tr><th>When</th><th>Item</th><th>For</th><th>Note</th><th></th></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap">{dateTime(b.start)} → {dateTime(b.end)}</td>
                  <td><b>{b.equipment.name}</b></td>
                  <td>{b.user.name}</td>
                  <td className="text-ink-2">{b.task?.title ?? b.note ?? ""}</td>
                  <td>{(b.userId === user.id || admin) && <form action={cancelBooking}><input type="hidden" name="id" value={b.id} /><button className="text-xs text-ink-2 hover:text-bad">Cancel</button></form>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
