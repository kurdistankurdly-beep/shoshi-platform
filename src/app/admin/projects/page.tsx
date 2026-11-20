import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { Submit } from "@/components/app/Submit";
import { createProject } from "@/app/actions/admin";
import { SERVICES, SIDE_LABEL, ROLE_LABEL } from "@/lib/constants";
import { day } from "@/lib/format";

export const metadata = { title: "Projects" };

export default async function Projects({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireStaff();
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
      <PageHead title="Projects" sub={`${projects.length} ${show === "done" ? "delivered" : "active"}`}>
        <Link href="/admin/projects" className={show ? "btn-k btn-sm" : "btn-d btn-sm"}>Active</Link>
        <Link href="/admin/projects?show=done" className={show ? "btn-d btn-sm" : "btn-k btn-sm"}>Delivered</Link>
      </PageHead>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-3">
          {projects.map((p) => (
            <Link key={p.id} href={`/admin/projects/${p.id}`} className="card block hover:border-teal">
              <div className="card-title">
                <span>{p.title} <span className="text-sm font-semibold text-ink-2">· {p.client.company}</span></span>
                <span className="flex gap-1.5"><span className={p.side === "DEV" ? "pill-o" : "pill-t"}>{SIDE_LABEL[p.side]}</span>{p.status === "REVIEW" && <span className="pill-y">Client review</span>}</span>
              </div>
              <Stages side={p.side} stage={p.stage} />
              <p className="mt-2 text-xs text-ink-2">{p.code} · due {day(p.dueDate)} · {p.tasks.length} open tasks · {p.manager?.name ?? "No manager"}</p>
            </Link>
          ))}
        </div>
        {admin && (
          <form action={createProject} className="card self-start">
            <div className="card-title">New project</div>
            <input name="title" className="input" placeholder="Project title" aria-label="Title" required />
            <select name="clientId" className="input mt-2" required aria-label="Client"><option value="">Choose client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}</select>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select name="side" className="input" aria-label="Side"><option value="PRODUCTION">Production</option><option value="DEV">Dev</option><option value="BOTH">Both</option></select>
              <select name="service" className="input" aria-label="Service">{SERVICES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
              <input name="priceUsd" type="number" className="input" placeholder="Price USD" aria-label="Price" />
              <input name="budgetHours" type="number" className="input" placeholder="Hour budget" aria-label="Hour budget" />
            </div>
            <select name="packageId" className="input mt-2" aria-label="Package"><option value="">No package</option>{packages.map((p) => <option key={p.id} value={p.id}>{p.nameEn}</option>)}</select>
            <select name="managerId" className="input mt-2" aria-label="Manager"><option value="">Me as manager</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({ROLE_LABEL[s.role]})</option>)}</select>
            <label className="label" htmlFor="dueDate">Due date</label>
            <input id="dueDate" name="dueDate" type="date" className="input" />
            <textarea name="brief" className="input mt-2 min-h-20" placeholder="Brief" aria-label="Brief" />
            <div className="mt-3"><Submit>Create project</Submit></div>
          </form>
        )}
      </div>
    </>
  );
}
