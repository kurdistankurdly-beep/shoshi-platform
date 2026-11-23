import Link from "next/link";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { IdeaForm } from "./IdeaForm";
import { answerQuote } from "@/app/actions/portal";
import { Submit } from "@/components/app/Submit";
import { usd } from "@/lib/format";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";

const PILL: Record<string, string> = { NEW: "pill-y", QUOTED: "pill-t", ACCEPTED: "pill-g", DECLINED: "pill-k" };

export default async function Ideas() {
  const user = await requireClient();
  const { p: t, locale } = await getPortalDict();
  const x = t.ideas;
  const ideas = await db.idea.findMany({ where: { clientId: user.client.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHead title={x.title} sub={x.sub} />
      <div className="grid gap-5 lg:grid-cols-2">
        <IdeaForm t={x.form} />
        <div className="grid content-start gap-3">
          {ideas.length === 0 && <Empty>{x.empty}</Empty>}
          {ideas.map((i) => (
            <div key={i.id} className="card border-s-4 border-s-yellow">
              <div className="card-title"><span>{i.title}</span><span className={PILL[i.status]}>{x.status[i.status]}</span></div>
              <p className="whitespace-pre-line text-sm">{i.body}</p>
              {i.aiBrief && (
                <div className="mt-3 rounded-xl bg-teal-l p-3 text-sm">
                  <b className="text-teal-d">{x.aiBrief}</b>
                  <p className="mt-1 whitespace-pre-line">{i.aiBrief}</p>
                </div>
              )}
              {i.reply && <div className="mt-3 rounded-xl bg-yellow-l p-3 text-sm"><b>Shoshi:</b> {i.reply}{i.quoteLowUsd ? <b className="num"> {x.quote} {usd(i.quoteLowUsd)}–{usd(i.quoteHighUsd ?? i.quoteLowUsd)}</b> : null}</div>}
              {i.status === "QUOTED" && (i.clientOkAt ? <p className="mt-2 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{x.saidYes}</p> : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={answerQuote}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="answer" value="yes" /><Submit className="btn-o btn-sm">{x.yes}</Submit></form>
                  <form action={answerQuote}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="answer" value="no" /><Submit className="btn-ghost btn-sm">{x.no}</Submit></form>
                </div>
              ))}
              <div className="mt-2 flex items-center gap-2 text-xs text-ink-2"><span className={i.side === "DEV" ? "pill-o" : "pill-t"}>{t.side[i.side]}</span>{dateIn(locale, i.createdAt, { day: "numeric", month: "short", year: "numeric" })}{i.projectId && <Link className="font-bold text-orange" href={`/portal/projects/${i.projectId}`}>{x.openProject}</Link>}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
