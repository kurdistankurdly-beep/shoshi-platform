import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { declineIdea, ideaToProject, replyIdea } from "@/app/actions/admin";
import { SIDE_LABEL } from "@/lib/constants";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";

export const metadata = { title: "Client ideas" };
const STATUS: Record<string, string> = { NEW: "pill-y", QUOTED: "pill-t", ACCEPTED: "pill-g", DECLINED: "pill-k" };
const STATUS_LABEL: Record<string, string> = { NEW: k("New"), QUOTED: k("Quoted"), ACCEPTED: k("Accepted"), DECLINED: k("Declined") };

export default async function Ideas() {
  await requireAdmin();
  const { t, dateTime } = await getAdminT();
  const ideas = await db.idea.findMany({ include: { client: true, author: true }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  const refs = await db.fileAsset.findMany({ where: { kind: "reference", projectId: null } });
  return (
    <>
      <PageHead title={t("Client ideas")} sub={t("Reply with a quote, then turn the idea into a project in one click.")} />
      {ideas.length === 0 && <Empty>{t("No ideas yet.")}</Empty>}
      <div className="grid gap-4 xl:grid-cols-2">
        {ideas.map((i) => (
          <div key={i.id} className="card">
            <div className="card-title"><span>{i.title} <span className="text-sm font-semibold text-ink-2">· {i.client?.company}</span></span><span className={STATUS[i.status]}>{t(STATUS_LABEL[i.status])}</span></div>
            <p className="whitespace-pre-line text-sm">{i.body}</p>
            {i.links && <p className="mt-1 break-all text-xs text-teal-d">{i.links}</p>}
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-ink-2">
              <span className={i.side === "DEV" ? "pill-o" : "pill-t"}>{t(SIDE_LABEL[i.side])}</span>{dateTime(i.createdAt)}{i.budgetUsd ? <span>{t("Budget {v}", { v: usd(i.budgetUsd) })}</span> : null}
              {refs.filter((f) => f.clientId === i.clientId && Math.abs(f.createdAt.getTime() - i.createdAt.getTime()) < 60000).map((f) => <a key={f.id} href={`/files/${f.id}`} target="_blank" className="font-bold text-teal-d">{f.name}</a>)}
            </div>
            {i.aiBrief && <div className="mt-3 rounded-xl bg-teal-l p-3 text-sm"><b className="text-teal-d">{t("AI brief")}</b><p className="mt-1 whitespace-pre-line">{i.aiBrief}</p></div>}
            {i.status === "ACCEPTED" && i.projectId ? (
              <Link href={`/admin/projects/${i.projectId}`} className="btn-k btn-sm mt-3">{t("Open project")}</Link>
            ) : i.status !== "DECLINED" && (
              <div className="mt-3 border-t border-line pt-3">
                <form action={replyIdea} className="grid gap-2 sm:grid-cols-[1fr_90px_90px_auto]">
                  <input type="hidden" name="id" value={i.id} />
                  <input name="reply" defaultValue={i.reply ?? ""} className="input" placeholder={t("Reply to the client")} aria-label={t("Reply to the client")} />
                  <input name="low" type="number" defaultValue={i.quoteLowUsd ?? ""} className="input" placeholder={t("From $")} aria-label={t("From $")} />
                  <input name="high" type="number" defaultValue={i.quoteHighUsd ?? ""} className="input" placeholder={t("To $")} aria-label={t("To $")} />
                  <Submit className="btn-t btn-sm">{t("Send quote")}</Submit>
                </form>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {i.clientOkAt && <span className="pill-g">{t("Client said yes")}</span>}
                  <form action={ideaToProject}><input type="hidden" name="id" value={i.id} /><Submit className="btn-o btn-sm">{t("Start project")}</Submit></form>
                  <form action={declineIdea}><input type="hidden" name="id" value={i.id} /><Submit className="btn-ghost btn-sm">{t("Decline")}</Submit></form>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
