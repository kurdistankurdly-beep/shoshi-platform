import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Icon } from "@/components/app/Icon";
import { PROJECT_STATUS_LABEL, TASK_STATUS_LABEL } from "@/lib/constants";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { INVOICE_STATUS_LABEL } from "@/lib/constants";

export const metadata = { title: "Search" };

type Hit = { href: string; title: string; sub: string; icon: string };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireStaff();
  const L = await getAdminT();
  const { t } = L;
  const admin = ADMIN_ROLES.includes(me.role);
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const groups: [string, Hit[]][] = [];
  if (q.length >= 2) {
    const has = { contains: q, mode: "insensitive" as const };
    const [projects, tasks, files, clients, invoices, leads, offers, applicants, gear] = await Promise.all([
      db.project.findMany({ where: { OR: [{ title: has }, { code: has }, { client: { company: has } }] }, include: { client: true }, take: 8 }),
      db.task.findMany({ where: { title: has, ...(admin ? {} : { assigneeId: me.id }) }, include: { project: true }, take: 8 }),
      db.fileAsset.findMany({ where: { name: has, projectId: { not: null } }, include: { project: true }, take: 8 }),
      admin ? db.client.findMany({ where: { OR: [{ company: has }, { contact: has }, { phone: has }, { email: has }] }, take: 8 }) : [],
      admin ? db.invoice.findMany({ where: { OR: [{ number: has }, { client: { company: has } }] }, include: { client: true }, take: 8 }) : [],
      admin ? db.lead.findMany({ where: { OR: [{ name: has }, { phone: has }, { company: has }] }, take: 8 }) : [],
      admin ? db.proposal.findMany({ where: { OR: [{ number: has }, { clientName: has }] }, take: 8 }) : [],
      admin ? db.jobApplication.findMany({ where: { OR: [{ name: has }, { phone: has }] }, include: { opening: true }, take: 8 }) : [],
      db.equipment.findMany({ where: { OR: [{ name: has }, { serial: has }] }, take: 8 }),
    ]);
    groups.push(
      [t("Projects"), projects.map((p) => ({ href: `/admin/projects/${p.id}`, title: `${p.code} · ${p.title}`, sub: `${p.client.company} · ${t(PROJECT_STATUS_LABEL[p.status])}`, icon: "projects" }))],
      [t("Tasks"), tasks.map((x) => ({ href: x.projectId ? `/admin/projects/${x.projectId}` : "/admin/tasks", title: x.title, sub: `${t(TASK_STATUS_LABEL[x.status])}${x.project ? ` · ${x.project.title}` : ""}${x.dueAt ? ` · ${t("due {d}", { d: L.day(x.dueAt) })}` : ""}`, icon: "tasks" }))],
      [t("Files"), files.map((f) => ({ href: `/admin/projects/${f.projectId}`, title: f.name, sub: f.project?.title ?? "", icon: "files" }))],
      [t("Clients"), clients.map((c) => ({ href: `/admin/clients/${c.id}`, title: c.company, sub: [c.contact, c.phone].filter(Boolean).join(" · "), icon: "clients" }))],
      [t("Invoices"), invoices.map((i) => ({ href: `/invoice/${i.id}`, title: `${i.number} · ${usd(i.totalUsd)}`, sub: `${i.client.company} · ${t(INVOICE_STATUS_LABEL[i.status])}`, icon: "invoices" }))],
      [t("Sales leads"), leads.map((l) => ({ href: "/admin/strategy#pipeline", title: l.name, sub: [l.phone, l.service].filter(Boolean).join(" · "), icon: "strategy" }))],
      [t("Price offers"), offers.map((x) => ({ href: `/p/${x.token}`, title: `${x.number} · ${usd(x.totalUsd)}`, sub: x.clientName, icon: "invoices" }))],
      [t("Applications"), applicants.map((x) => ({ href: "/admin/team/hiring#applications", title: x.name, sub: [x.phone, x.opening?.titleEn ?? t("Open application")].join(" · "), icon: "team" }))],
      [t("Equipment"), gear.map((x) => ({ href: `/admin/equipment/${x.id}`, title: x.name, sub: x.serial ?? "", icon: "gear" }))],
    );
  }
  const found = groups.filter(([, h]) => h.length);
  return (
    <>
      <PageHead title={t("Search")} />
      <form className="mb-5 flex gap-2">
        <input name="q" defaultValue={q} autoFocus placeholder={t("Project, client, task, file, invoice number, phone…")} className="input max-w-xl" aria-label={t("Search")} />
        <button className="btn-d">{t("Search")}</button>
      </form>
      {q.length >= 2 && !found.length && <Empty>{t("Nothing found for “{q}”.", { q })}</Empty>}
      <div className="grid gap-5 lg:grid-cols-2">
        {found.map(([name, hits]) => (
          <section key={name} className="card">
            <div className="card-title">{name} <span className="pill-k">{hits.length}</span></div>
            <ul className="divide-y divide-line">
              {hits.map((h) => (
                <li key={h.href + h.title}>
                  <Link href={h.href} className="flex items-center gap-3 py-2.5 hover:text-orange-d">
                    <Icon name={h.icon} size={18} className="shrink-0 text-ink-2" />
                    <span className="min-w-0"><b className="block truncate">{h.title}</b><span className="block truncate text-xs text-ink-2">{h.sub}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
