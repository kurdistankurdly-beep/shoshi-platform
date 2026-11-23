import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";
import { clientCloseTicket, clientTicketReply } from "@/app/actions/support";
import { TICKET_PILL } from "@/lib/tickets";

export default async function Ticket({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClient();
  const { id } = await params;
  const { p, locale, dir } = await getPortalDict();
  const x = p.support;
  const t = await db.ticket.findFirst({ where: { id, clientId: user.client.id }, include: { project: true, replies: { include: { author: true }, orderBy: { createdAt: "asc" } } } });
  if (!t) notFound();
  const when = (d: Date) => dateIn(locale, d, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const messages = [{ id: "first", body: t.body, at: t.createdAt, mine: true, name: x.you }, ...t.replies.map((r) => ({ id: r.id, body: r.body, at: r.createdAt, mine: r.author?.role === "CLIENT", name: r.author?.role === "CLIENT" ? x.you : `${r.author?.name ?? "Shoshi"} · Shoshi` }))];
  return (
    <>
      <Link href="/portal/support" className="text-sm font-bold text-teal-d hover:underline">{dir === "rtl" ? "→" : "←"} {x.back}</Link>
      <PageHead title={t.title} sub={`${t.number}${t.project ? ` · ${t.project.title}` : ""} · ${x.opened} ${when(t.createdAt)}`}>
        <span className={TICKET_PILL[t.status]}>{x.status[t.status as keyof typeof x.status]}</span>
      </PageHead>
      <div className="grid max-w-3xl gap-3">
        {messages.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-2xl p-4 text-sm ${m.mine ? "justify-self-end bg-teal-l" : "justify-self-start border border-line bg-white"}`}>
            <div className="mb-1 flex justify-between gap-4 text-xs text-ink-2"><b>{m.name}</b><span className="num">{when(m.at)}</span></div>
            <p dir="auto" className="whitespace-pre-line text-start">{m.body}</p>
          </div>
        ))}
        <form action={clientTicketReply} className="card mt-2">
          <input type="hidden" name="id" value={t.id} />
          <label className="label mt-0" htmlFor="body">{x.reply}</label>
          <textarea id="body" name="body" className="input min-h-24" required />
          <div className="mt-3 flex flex-wrap gap-2">
            <Submit>{x.replyBtn}</Submit>
          </div>
        </form>
        {t.status !== "DONE" && (
          <form action={clientCloseTicket}><input type="hidden" name="id" value={t.id} /><button className="btn-ghost btn-sm">{x.close}</button></form>
        )}
      </div>
    </>
  );
}
