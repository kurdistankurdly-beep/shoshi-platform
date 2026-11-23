import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { TaskCard } from "@/components/app/TaskCard";
import { Submit } from "@/components/app/Submit";
import { createTask } from "@/app/actions/admin";
import { REPEATS, REPEAT_LABEL } from "@/lib/repeat";
import { ROLE_LABEL, TASK_STATUS_LABEL } from "@/lib/constants";
import { getAdminT } from "@/lib/admin-i18n";

export const metadata = { title: "Tasks" };
const COLS = ["TODO", "IN_PROGRESS", "DONE"] as const;

export default async function Tasks({ searchParams }: { searchParams: Promise<{ who?: string; role?: string }> }) {
  const user = await requireStaff();
  const { t } = await getAdminT();
  const sp = await searchParams;
  const admin = ADMIN_ROLES.includes(user.role);
  const staff = await db.user.findMany({ where: { role: { not: "CLIENT" }, active: true }, orderBy: { name: "asc" } });
  // Everyone sees their own board; managers can switch to anyone or a whole role.
  const who = sp.who ?? (admin ? "all" : user.id);
  const where: Prisma.TaskWhereInput = {
    ...(who !== "all" ? { assigneeId: who } : {}),
    ...(sp.role ? { role: sp.role as Prisma.TaskWhereInput["role"] } : {}),
    OR: [{ status: { not: "DONE" } }, { completedAt: { gte: new Date(Date.now() - 7 * 864e5) } }],
  };
  const [tasks, projects] = await Promise.all([
    db.task.findMany({ where, include: { project: true, assignee: true }, orderBy: [{ dueAt: "asc" }] }),
    db.project.findMany({ where: { status: { notIn: ["DELIVERED", "CANCELLED"] } }, orderBy: { title: "asc" } }),
  ]);
  const chip = (on: boolean) => `rounded-full border-2 px-3.5 py-1.5 text-[13px] font-bold ${on ? "border-ink bg-ink text-white" : "border-line bg-white"}`;
  const roles = ["VIDEOGRAPHER", "EDITOR", "DESIGNER", "DEVELOPER", "MANAGER"] as const;
  return (
    <>
      <PageHead title={t("Tasks")} sub={t("Done tasks stay on the board for 7 days.")} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/admin/tasks?who=${user.id}`} className={chip(who === user.id && !sp.role)}>{t("My board")}</Link>
        {admin && <Link href="/admin/tasks?who=all" className={chip(who === "all" && !sp.role)}>{t("Everyone")}</Link>}
        {admin && roles.map((r) => <Link key={r} href={`/admin/tasks?who=all&role=${r}`} className={chip(sp.role === r)}>{t(ROLE_LABEL[r])}</Link>)}
        {admin && (
          <form className="ms-auto">
            <select name="who" defaultValue={who} className="input w-auto py-1.5" aria-label={t("Person")}>
              <option value="all">{t("Everyone")}</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name} · {t(ROLE_LABEL[s.role])}</option>)}
            </select>
            <button className="btn-k btn-sm ms-2">{t("Show")}</button>
          </form>
        )}
      </div>
      <div className="grid gap-5 xl:grid-cols-[3fr_1fr]">
        <div className="grid gap-4 md:grid-cols-3">
          {COLS.map((c) => {
            const list = tasks.filter((x) => x.status === c);
            return (
              <div key={c} className="min-h-48 rounded-2xl bg-[#eaf0f2] p-3">
                <h3 className="mb-2.5 flex justify-between px-1 text-sm font-extrabold">{t(TASK_STATUS_LABEL[c])}<span className="text-ink-2">{list.length}</span></h3>
                <div className="grid gap-2.5">{list.map((x) => <TaskCard key={x.id} me={user} t={x} showWho={who === "all"} />)}</div>
              </div>
            );
          })}
        </div>
        <form action={createTask} className="card self-start scroll-mt-24 target:ring-2 target:ring-orange" id="new-task">
          <div className="card-title">{t("New task")}</div>
          <input name="title" className="input" placeholder={t("What needs doing")} aria-label={t("Title")} required />
          <textarea name="details" className="input mt-2" placeholder={t("Details (optional)")} aria-label={t("Details")} />
          {admin ? (
            <select name="assigneeId" className="input mt-2" aria-label={t("Assign to")} defaultValue={who !== "all" ? who : user.id}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name} · {t(ROLE_LABEL[s.role])}</option>)}</select>
          ) : <input type="hidden" name="assigneeId" value={user.id} />}
          <select name="projectId" className="input mt-2" aria-label={t("Project")}><option value="">{t("No project")}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
          <div className="mt-2 grid gap-2">
            <select name="side" className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option></select>
            <select name="priority" className="input" aria-label={t("Priority")}><option value="NORMAL">{t("Normal")}</option><option value="HIGH">{t("High")}</option><option value="URGENT">{t("Urgent")}</option><option value="LOW">{t("Low")}</option></select>
          </div>
          <input name="dueAt" type="datetime-local" className="input mt-2" aria-label={t("Due")} />
          <select name="repeat" className="input mt-2" aria-label={t("Repeat")}><option value="">{t("Does not repeat")}</option>{REPEATS.map((r) => <option key={r} value={r}>{t(REPEAT_LABEL[r])}</option>)}</select>
          <input name="location" className="input mt-2" placeholder={t("Location (for shoots)")} aria-label={t("Location")} />
          <textarea name="checklist" className="input mt-2" placeholder={t("Checklist, one per line\nShot list, gear, etc.")} aria-label={t("Checklist")} />
          <div className="mt-3"><Submit>{t("Add task")}</Submit></div>
        </form>
      </div>
    </>
  );
}
