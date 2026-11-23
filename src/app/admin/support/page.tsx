import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";
import { PRIORITY_LABEL } from "@/lib/constants";
import { canSupport, TARGET_HOURS, TICKET_PILL, waitingHours } from "@/lib/tickets";

export const metadata = { title: "Support" };
const LABEL: Record<string, string> = { OPEN: k("Open"), IN_PROGRESS: k("Working on it"), WAITING: k("Waiting for client"), DONE: k("Fixed") };
const PRIO_PILL: Record<string, string> = { URGENT: "pill-r", HIGH: "pill-o", NORMAL: "pill-k", LOW: "pill-k" };

export default async function Support({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const me = await requireStaff();
  if (!canSupport(me.role)) redirect("/admin");
  const { t, dateTime } = await getAdminT();
  const show = (await searchParams).show;
  const where = show === "done" ? { status: "DONE" } : show === "mine" ? { assigneeId: me.id, status: { not: "DONE" } } : { status: { not: "DONE" } };
  const tickets = await db.ticket.findMany({ where, include: { client: true, project: true, assignee: true }, orderBy: [{ createdAt: "desc" }], take: 200 });
  const order = { URGENT: 0, HIGH: 1, NORMAL: 2, LOW: 3 } as const;
  if (show !== "done") tickets.sort((a, b) => order[a.priority] - order[b.priority] || a.createdAt.getTime() - b.createdAt.getTime());
  const tab = (key: string | undefined, label: string) => <Link href={key ? `/admin/support?show=${key}` : "/admin/support"} className={show === key ? "btn-k btn-sm" : "btn-ghost btn-sm"}>{label}</Link>;

  return (
    <>
      <PageHead title={t("Support")} sub={t("Client requests about finished websites, apps and systems. Urgent first.")}>
        <div className="flex gap-1">{tab(undefined, t("Open"))}{tab("mine", t("Mine"))}{tab("done", t("Fixed"))}</div>
      </PageHead>
      {tickets.length === 0 && <Empty>{t("No tickets here.")}</Empty>}
      <div className="card overflow-x-auto p-0">
        {tickets.length > 0 && (
          <table className="tbl">
            <thead><tr><th>{t("Ticket")}</th><th>{t("Client")}</th><th>{t("Urgency")}</th><th>{t("Status")}</th><th>{t("Who")}</th><th>{t("Waiting")}</th></tr></thead>
            <tbody>
              {tickets.map((x) => {
                const wait = waitingHours(x.createdAt, x.firstReplyAt);
                const late = wait != null && wait >= TARGET_HOURS[x.priority];
                return (
                  <tr key={x.id}>
                    <td><Link href={`/admin/support/${x.id}`} className="font-bold hover:text-orange"><span className="num me-1.5 text-ink-2">{x.number}</span>{x.title}</Link>{x.project && <span className="block text-xs text-ink-2">{x.project.code} {x.project.title}</span>}</td>
                    <td>{x.client.company}</td>
                    <td><span className={PRIO_PILL[x.priority]}>{t(PRIORITY_LABEL[x.priority])}</span></td>
                    <td><span className={TICKET_PILL[x.status]}>{t(LABEL[x.status])}</span></td>
                    <td>{x.assignee?.name ?? <span className="text-ink-2">—</span>}</td>
                    <td className="num text-xs">{wait == null ? <span className="text-ink-2">{dateTime(x.updatedAt)}</span> : <b className={late ? "text-bad" : ""}>{t("{n} h without answer", { n: wait })}</b>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
