import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { createStaff, updateStaff } from "@/app/actions/admin";
import { ROLE_LABEL } from "@/lib/constants";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { StaffPassword } from "./StaffPassword";
import { AddPanel } from "@/components/app/AddPanel";
import Link from "next/link";

export const metadata = { title: "Team" };

export default async function Team() {
  const me = await requireAdmin();
  const { t, hours } = await getAdminT();
  const owner = me.role === "OWNER";
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const staff = await db.user.findMany({
    where: { role: { not: "CLIENT" } },
    include: { timeLogs: { where: { date: { gte: monthStart } } }, tasks: { where: { OR: [{ status: { not: "DONE" } }, { completedAt: { gte: monthStart } }] } } },
    orderBy: [{ active: "desc" }, { role: "asc" }],
  });
  const newApps = await db.jobApplication.count({ where: { status: "NEW" } });
  return (
    <>
      <PageHead title={t("Team")} sub={t("Roles, this month's work and pay.")}>
        <Link href="/admin/team/reports" className="btn-ghost btn-sm">{t("Check-ins")}</Link>
        <Link href="/admin/team/hiring" className="btn-ghost btn-sm">{t("Hiring")}{newApps > 0 && <span className="pill-o ms-1">{newApps}</span>}</Link>
      </PageHead>
      {owner && (
        <AddPanel id="add-member" label={t("Add team member")}>
          <form action={createStaff}>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <input name="name" className="input" placeholder={t("Name")} aria-label={t("Name")} required />
              <input name="email" type="email" className="input" placeholder={t("Email (login)")} aria-label={t("Email (login)")} required />
              <input name="password" className="input" placeholder={t("First password")} aria-label={t("First password")} minLength={8} required />
              <input name="phone" className="input" placeholder={t("Phone")} aria-label={t("Phone")} />
              <select name="role" className="input" aria-label={t("Role")}>{(["VIDEOGRAPHER", "EDITOR", "DESIGNER", "DEVELOPER", "MANAGER"] as const).map((r) => <option key={r} value={r}>{t(ROLE_LABEL[r])}</option>)}</select>
              <input name="hourlyCost" type="number" className="input" placeholder={t("Cost $/hour")} aria-label={t("Cost $/hour")} />
              <input name="monthlySalary" type="number" className="input" placeholder={t("Salary $")} aria-label={t("Salary $")} />
            </div>
            <div className="mt-3"><Submit>{t("Add member")}</Submit></div>
          </form>
        </AddPanel>
      )}
      <div>
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>{t("Name")}</th><th>{t("Role")}</th><th>{t("Hours this month")}</th><th>{t("Tasks done")}</th><th>{t("On time")}</th>{owner && <th>{t("Pay")}</th>}</tr></thead>
            <tbody>
              {staff.map((u) => {
                const done = u.tasks.filter((x) => x.status === "DONE");
                const onTime = done.filter((x) => !x.dueAt || (x.completedAt && x.completedAt <= x.dueAt)).length;
                return (
                  <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                    <td><b>{u.name}</b><span className="block text-xs text-ink-2">{u.email}</span></td>
                    <td>{u.jobTitle ?? t(ROLE_LABEL[u.role])}</td>
                    <td className="num">{hours(u.timeLogs.reduce((a, l) => a + l.minutes, 0))}</td>
                    <td className="num">{done.length} <span className="text-xs text-ink-2">/ {u.tasks.length}</span></td>
                    <td>{done.length ? <span className={onTime / done.length >= 0.8 ? "pill-g" : "pill-y"}>{Math.round((onTime / done.length) * 100)}%</span> : "—"}</td>
                    {owner && (
                      <td>
                        {u.role !== "OWNER" && (
                          <details className="pay-edit group">
                            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-1.5 text-xs [&::-webkit-details-marker]:hidden">
                              <span className="num font-bold">{usd(u.hourlyCost)}{t("/h")}</span>
                              <span className="text-ink-2">·</span>
                              <span className="num font-bold">{usd(u.monthlySalary)}{t("/month")}</span>
                              {!u.active && <span className="pill-k">{t("Not active")}</span>}
                              {u.showOnSite && <span className="pill-t">{t("On website")}</span>}
                              <span className="ms-1 font-bold text-teal-d group-open:hidden">{t("Edit")}</span>
                            </summary>
                            <form action={updateStaff} className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-panel p-2 text-xs">
                              <input type="hidden" name="id" value={u.id} />
                              <label>{t("$/h")} <input name="hourlyCost" type="number" defaultValue={u.hourlyCost} className="input w-16 px-2 py-1 text-xs" /></label>
                              <label>{t("Salary")} <input name="monthlySalary" type="number" defaultValue={u.monthlySalary} className="input w-20 px-2 py-1 text-xs" /></label>
                              <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={u.active} /> {t("Active")}</label>
                              <label className="flex items-center gap-1"><input type="checkbox" name="showOnSite" defaultChecked={u.showOnSite} /> {t("On website")}</label>
                              <Submit className="btn-k btn-sm">{t("Save")}</Submit>
                            </form>
                            <StaffPassword id={u.id} phone={u.phone} site={process.env.SITE_URL ?? "http://localhost:3000"}
                              t={{ button: t("Forgot password? Make a new one"), once: t("Shown only once."), wa: t("Send by WhatsApp"), msg: t("Hello {name}! Your new Shoshi password.\nOpen: {site}/login\nEmail: {email}\nPassword: {password}\nPlease change it in \"My profile\".", { name: u.name }) }} />
                          </details>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {owner && <p className="mt-3 text-xs text-ink-2">{t("Monthly salaries total:")} <b>{usd(staff.filter((u) => u.active).reduce((a, u) => a + u.monthlySalary, 0))}</b>. {t("The hourly cost is used to calculate each project's real profit.")}</p>}
        </div>
      </div>
    </>
  );
}
