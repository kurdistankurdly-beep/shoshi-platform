import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { Submit } from "@/components/app/Submit";
import { createProject } from "@/app/actions/admin";
import { SERVICES, SIDE_LABEL, ROLE_LABEL } from "@/lib/constants";
import { getAdminT } from "@/lib/admin-i18n";
import { getPortalDict } from "@/lib/portal-i18n";

export const metadata = { title: "Projects" };

export default async function Projects({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireStaff();
  const L = await getAdminT();
  const { t } = L;
  const { p: pd } = await getPortalDict();
  const show = (await searchParams).show;
  const admin = ADMIN_ROLES.includes(user.role);
  const [projects, clients, packages, staff] = await Promise.all([
    db.project.findMany({
      where: show === "done" ? { status: "DELIVERED" } : { status: { notIn: ["DELIVERED", "CANCELLED"] } },
      include: { client: true, manager: true, tasks: { where: { status: { not: "DONE" } } } },
      orderBy: { dueDate: "asc" },
    }),
    admin ? db.client.findMany({ orderBy: { company: "asc" } }) : [],
    admin ? db.package.findMany({ where: { active: true } }) : [],
    admin ? db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER", "DEVELOPER"] }, active: true } }) : [],
  ]);
  return (
    <>
      <PageHead title={t("Projects")} sub={show === "done" ? t("{n} delivered", { n: projects.length }) : t("{n} active", { n: projects.length })}>
        <Link href="/admin/projects" className={show ? "btn-k btn-sm" : "btn-d btn-sm"}>{t("Active")}</Link>
        <Link href="/admin/projects?show=done" className={show ? "btn-d btn-sm" : "btn-k btn-sm"}>{t("Delivered")}</Link>
      </PageHead>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-3">
          {projects.map((p) => (
            <Link key={p.id} href={`/admin/projects/${p.id}`} className="card block hover:border-teal">
              <div className="card-title">
                <span>{p.title} <span className="text-sm font-semibold text-ink-2">· {p.client.company}</span></span>
                <span className="flex gap-1.5"><span className={p.side === "DEV" ? "pill-o" : "pill-t"}>{t(SIDE_LABEL[p.side])}</span>{p.status === "REVIEW" && <span className="pill-y">{t("Client review")}</span>}</span>
              </div>
              <Stages side={p.side} stage={p.stage} labels={pd.stages[p.side]} />
              <p className="mt-2 text-xs text-ink-2">{p.code} · {t("due {d}", { d: L.day(p.dueDate) })} · {t("{n} open tasks", { n: p.tasks.length })} · {p.manager?.name ?? t("No manager")}</p>
            </Link>
          ))}
        </div>
        {admin && (
          <form action={createProject} id="new-project" className="card self-start scroll-mt-6">
            <div className="card-title">{t("New project")}</div>
            <input name="title" className="input" placeholder={t("Project title")} aria-label={t("Title")} required />
            <select name="clientId" className="input mt-2" required aria-label={t("Client")}><option value="">{t("Choose client")}</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}</select>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select name="side" className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option><option value="BOTH">{t("Both")}</option></select>
              <select name="service" className="input" aria-label={t("Service")}>{SERVICES.map((s) => <option key={s.key} value={s.key}>{t(s.label)}</option>)}</select>
              <input name="priceUsd" type="number" className="input" placeholder={t("Price USD")} aria-label={t("Price")} />
              <input name="budgetHours" type="number" className="input" placeholder={t("Hour budget")} aria-label={t("Hour budget")} />
            </div>
            <select name="packageId" className="input mt-2" aria-label={t("Package")}><option value="">{t("No package")}</option>{packages.map((p) => <option key={p.id} value={p.id}>{p.nameEn}</option>)}</select>
            <select name="managerId" className="input mt-2" aria-label={t("Manager")}><option value="">{t("Me as manager")}</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({t(ROLE_LABEL[s.role])})</option>)}</select>
            <label className="label" htmlFor="dueDate">{t("Due date")}</label>
            <input id="dueDate" name="dueDate" type="date" className="input" />
            <textarea name="brief" className="input mt-2 min-h-20" placeholder={t("Brief")} aria-label={t("Brief")} />
            <label className="mt-2 flex items-start gap-2 text-sm"><input type="checkbox" name="plan" value="1" defaultChecked className="mt-0.5 h-4 w-4 accent-teal" /><span>{t("Add the usual tasks for this service, with dates and people")}</span></label>
            <div className="mt-3"><Submit>{t("Create project")}</Submit></div>
          </form>
        )}
      </div>
    </>
  );
}
