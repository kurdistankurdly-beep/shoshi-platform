import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { createStaff, updateStaff } from "@/app/actions/admin";
import { ROLE_LABEL } from "@/lib/constants";
import { hours, usd } from "@/lib/format";

export const metadata = { title: "Team" };

export default async function Team() {
  const me = await requireAdmin();
  const owner = me.role === "OWNER";
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const staff = await db.user.findMany({
    where: { role: { not: "CLIENT" } },
    include: { timeLogs: { where: { date: { gte: monthStart } } }, tasks: { where: { OR: [{ status: { not: "DONE" } }, { completedAt: { gte: monthStart } }] } } },
    orderBy: [{ active: "desc" }, { role: "asc" }],
  });
  return (
    <>
      <PageHead title="Team" sub="Roles, this month's work and pay." />
      <div className="grid gap-5 lg:grid-cols-[3fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Role</th><th>Hours this month</th><th>Tasks done</th><th>On time</th>{owner && <th>Pay</th>}</tr></thead>
            <tbody>
              {staff.map((u) => {
                const done = u.tasks.filter((t) => t.status === "DONE");
                const onTime = done.filter((t) => !t.dueAt || (t.completedAt && t.completedAt <= t.dueAt)).length;
                return (
                  <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                    <td><b>{u.name}</b><span className="block text-xs text-ink-2">{u.email}</span></td>
                    <td>{ROLE_LABEL[u.role]}</td>
                    <td className="num">{hours(u.timeLogs.reduce((a, l) => a + l.minutes, 0))}</td>
                    <td className="num">{done.length} <span className="text-xs text-ink-2">/ {u.tasks.length}</span></td>
                    <td>{done.length ? <span className={onTime / done.length >= 0.8 ? "pill-g" : "pill-y"}>{Math.round((onTime / done.length) * 100)}%</span> : "—"}</td>
                    {owner && (
                      <td>
                        {u.role !== "OWNER" && (
                          <form action={updateStaff} className="flex flex-wrap items-center gap-1 text-xs">
                            <input type="hidden" name="id" value={u.id} />
                            <label>$/h <input name="hourlyCost" type="number" defaultValue={u.hourlyCost} className="input w-16 px-2 py-1 text-xs" /></label>
                            <label>Salary <input name="monthlySalary" type="number" defaultValue={u.monthlySalary} className="input w-20 px-2 py-1 text-xs" /></label>
                            <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={u.active} /> Active</label>
                            <label className="flex items-center gap-1"><input type="checkbox" name="showOnSite" defaultChecked={u.showOnSite} /> On website</label>
                            <Submit className="btn-k btn-sm">Save</Submit>
                          </form>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {owner && <p className="mt-3 text-xs text-ink-2">Monthly salaries total: <b>{usd(staff.filter((u) => u.active).reduce((a, u) => a + u.monthlySalary, 0))}</b>. The hourly cost is used to calculate each project&apos;s real profit.</p>}
        </div>
        {owner && (
          <form action={createStaff} className="card self-start">
            <div className="card-title">Add team member</div>
            <input name="name" className="input" placeholder="Name" aria-label="Name" required />
            <input name="email" type="email" className="input mt-2" placeholder="Email (login)" aria-label="Email" required />
            <input name="password" className="input mt-2" placeholder="First password" aria-label="Password" minLength={8} required />
            <input name="phone" className="input mt-2" placeholder="Phone" aria-label="Phone" />
            <select name="role" className="input mt-2" aria-label="Role">{(["VIDEOGRAPHER", "EDITOR", "DESIGNER", "DEVELOPER", "MANAGER"] as const).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input name="hourlyCost" type="number" className="input" placeholder="Cost $/hour" aria-label="Hourly cost" />
              <input name="monthlySalary" type="number" className="input" placeholder="Salary $" aria-label="Salary" />
            </div>
            <div className="mt-3"><Submit>Add member</Submit></div>
          </form>
        )}
      </div>
    </>
  );
}
