import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Icon } from "@/components/app/Icon";
import { PROJECT_STATUS_LABEL, TASK_STATUS_LABEL } from "@/lib/constants";
import { day, usd } from "@/lib/format";

export const metadata = { title: "Search" };

type Hit = { href: string; title: string; sub: string; icon: string };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireStaff();
  const admin = ADMIN_ROLES.includes(me.role);
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const groups: [string, Hit[]][] = [];
  if (q.length >= 2) {
    const has = { contains: q, mode: "insensitive" as const };
    const [projects, tasks, files, clients, invoices, leads] = await Promise.all([
      db.project.findMany({ where: { OR: [{ title: has }, { code: has }, { client: { company: has } }] }, include: { client: true }, take: 8 }),
      db.task.findMany({ where: { title: has, ...(admin ? {} : { assigneeId: me.id }) }, include: { project: true }, take: 8 }),
      db.fileAsset.findMany({ where: { name: has, projectId: { not: null } }, include: { project: true }, take: 8 }),
      admin ? db.client.findMany({ where: { OR: [{ company: has }, { contact: has }, { phone: has }, { email: has }] }, take: 8 }) : [],
      admin ? db.invoice.findMany({ where: { OR: [{ number: has }, { client: { company: has } }] }, include: { client: true }, take: 8 }) : [],
      admin ? db.lead.findMany({ where: { OR: [{ name: has }, { phone: has }, { company: has }] }, take: 8 }) : [],
    ]);
    groups.push(
      ["Projects", projects.map((p) => ({ href: `/admin/projects/${p.id}`, title: `${p.code} · ${p.title}`, sub: `${p.client.company} · ${PROJECT_STATUS_LABEL[p.status]}`, icon: "projects" }))],
      ["Tasks", tasks.map((t) => ({ href: t.projectId ? `/admin/projects/${t.projectId}` : "/admin/tasks", title: t.title, sub: `${TASK_STATUS_LABEL[t.status]}${t.project ? ` · ${t.project.title}` : ""}${t.dueAt ? ` · due ${day(t.dueAt)}` : ""}`, icon: "tasks" }))],
      ["Files", files.map((f) => ({ href: `/admin/projects/${f.projectId}`, title: f.name, sub: f.project?.title ?? "", icon: "files" }))],
      ["Clients", clients.map((c) => ({ href: `/admin/clients#${c.id}`, title: c.company, sub: [c.contact, c.phone].filter(Boolean).join(" · "), icon: "clients" }))],
      ["Invoices", invoices.map((i) => ({ href: `/admin/finance/invoices/${i.id}`, title: `${i.number} · ${usd(i.totalUsd)}`, sub: `${i.client.company} · ${i.status.toLowerCase()}`, icon: "invoices" }))],
      ["Sales leads", leads.map((l) => ({ href: "/admin/strategy", title: l.name, sub: [l.phone, l.service].filter(Boolean).join(" · "), icon: "strategy" }))],
    );
  }
  const found = groups.filter(([, h]) => h.length);
  return (
    <>
      <PageHead title="Search" />
      <form className="mb-5 flex gap-2">
        <input name="q" defaultValue={q} autoFocus placeholder="Project, client, task, file, invoice number, phone…" className="input max-w-xl" aria-label="Search" />
        <button className="btn-d">Search</button>
      </form>
      {q.length >= 2 && !found.length && <Empty>Nothing found for “{q}”.</Empty>}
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
