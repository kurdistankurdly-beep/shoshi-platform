import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";
import { PRIORITY_LABEL } from "@/lib/constants";
import { assignTicket, staffTicketReply } from "@/app/actions/support";
import { canSupport, TICKET_PILL } from "@/lib/tickets";

export const metadata = { title: "Ticket" };
const LABEL: Record<string, string> = { OPEN: k("Open"), IN_PROGRESS: k("Working on it"), WAITING: k("Waiting for client"), DONE: k("Fixed") };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff();
  if (!canSupport(me.role)) redirect("/admin");
  const { id } = await params;
  const { t, dateTime, dir } = await getAdminT();
  const x = await db.ticket.findUnique({ where: { id }, include: { client: true, project: true, author: true, assignee: true, replies: { include: { author: true }, orderBy: { createdAt: "asc" } } } });
  if (!x) notFound();
  const team = await db.user.findMany({ where: { active: true, role: { in: ["DEVELOPER", "MANAGER", "OWNER"] } }, orderBy: [{ role: "asc" }, { name: "asc" }] });
  const thread = [{ id: "first", body: x.body, at: x.createdAt, client: true, name: x.author?.name ?? x.client.contact }, ...x.replies.map((r) => ({ id: r.id, body: r.body, at: r.createdAt, client: r.author?.role === "CLIENT", name: r.author?.name ?? "—" }))];

  return (
    <>
      <Link href="/admin/support" className="text-sm font-bold text-teal-d hover:underline">{dir === "rtl" ? "→" : "←"} {t("Support")}</Link>
      <PageHead title={`${x.number} · ${x.title}`} sub={`${x.client.company}${x.project ? ` · ${x.project.code} ${x.project.title}` : ""} · ${dateTime(x.createdAt)}`}>
        <span className={TICKET_PILL[x.status]}>{t(LABEL[x.status])}</span>
      </PageHead>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-3">
          {thread.map((m) => (
            <div key={m.id} className={`max-w-[85%] rounded-2xl p-4 text-sm ${m.client ? "justify-self-start border border-line bg-white" : "justify-self-end bg-teal-l"}`}>
              <div className="mb-1 flex justify-between gap-4 text-xs text-ink-2"><b>{m.name}{m.client ? ` · ${x.client.company}` : ""}</b><span className="num">{dateTime(m.at)}</span></div>
              <p dir="auto" className="whitespace-pre-line text-start">{m.body}</p>
            </div>
          ))}
          <form action={staffTicketReply} className="card mt-2">
            <input type="hidden" name="id" value={x.id} />
            <label className="label mt-0" htmlFor="body">{t("Answer the client")}</label>
            <textarea id="body" name="body" className="input min-h-28" placeholder={t("What you found and what you did. Plain words.")} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="text-sm" htmlFor="status">{t("Then set it to")}</label>
              <select id="status" name="status" className="input w-auto py-1.5" defaultValue={x.status === "OPEN" ? "IN_PROGRESS" : x.status}>
                {(["OPEN", "IN_PROGRESS", "WAITING", "DONE"] as const).map((s) => <option key={s} value={s}>{t(LABEL[s])}</option>)}
              </select>
              <Submit>{t("Send")}</Submit>
            </div>
          </form>
        </div>
        <form action={assignTicket} className="card self-start">
          <input type="hidden" name="id" value={x.id} />
          <div className="card-title">{t("Who fixes it")}</div>
          <select name="assigneeId" className="input" defaultValue={x.assigneeId ?? ""} aria-label={t("Who fixes it")}>
            <option value="">—</option>
            {team.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <label className="label" htmlFor="priority">{t("Urgency")}</label>
          <select id="priority" name="priority" className="input" defaultValue={x.priority}>
            {(["URGENT", "HIGH", "NORMAL", "LOW"] as const).map((p) => <option key={p} value={p}>{t(PRIORITY_LABEL[p])}</option>)}
          </select>
          <div className="mt-3"><Submit className="btn-k btn-sm">{t("Save")}</Submit></div>
          {x.client.phone && <a className="mt-3 block text-sm font-bold text-teal-d" target="_blank" href={`https://wa.me/${x.client.phone.replace(/\D/g, "")}`}>{t("WhatsApp {name}", { name: x.client.contact })}</a>}
        </form>
      </div>
    </>
  );
}
