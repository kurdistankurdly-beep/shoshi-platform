import Link from "next/link";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";
import { TicketForm } from "./TicketForm";
import { TICKET_PILL } from "@/lib/tickets";


export default async function Support() {
  const user = await requireClient();
  const { p, locale } = await getPortalDict();
  const x = p.support;
  const [tickets, projects] = await Promise.all([
    db.ticket.findMany({ where: { clientId: user.client.id }, orderBy: [{ closedAt: { sort: "desc", nulls: "first" } }, { updatedAt: "desc" }], include: { project: true, _count: { select: { replies: true } } } }),
    db.project.findMany({ where: { clientId: user.client.id, status: { not: "CANCELLED" } }, select: { id: true, title: true }, orderBy: [{ side: "desc" }, { createdAt: "desc" }] }),
  ]);
  return (
    <>
      <PageHead title={x.title} sub={x.sub} />
      <div className="grid gap-5 lg:grid-cols-2">
        <TicketForm t={x} projects={projects} />
        <div className="grid content-start gap-3">
          <h2 className="text-lg font-black">{x.mine}</h2>
          {tickets.length === 0 && <Empty>{x.empty}</Empty>}
          {tickets.map((t) => (
            <Link key={t.id} href={`/portal/support/${t.id}`} className={`card block hover:border-teal ${t.status === "DONE" ? "opacity-70" : ""}`}>
              <div className="card-title"><span>{t.title}</span><span className={TICKET_PILL[t.status]}>{x.status[t.status as keyof typeof x.status]}</span></div>
              <p className="text-xs text-ink-2"><span className="num">{t.number}</span>{t.project ? ` · ${t.project.title}` : ""} · {dateIn(locale, t.createdAt)} · 💬 <span className="num">{t._count.replies}</span></p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
