import Link from "next/link";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { IdeaForm } from "./IdeaForm";
import { SIDE_LABEL } from "@/lib/constants";
import { dayFull, usd } from "@/lib/format";

const STATUS: Record<string, [string, string]> = { NEW: ["pill-y", "Waiting for quote"], QUOTED: ["pill-t", "Quote ready"], ACCEPTED: ["pill-g", "Started"], DECLINED: ["pill-k", "Closed"] };

export default async function Ideas() {
  const user = await requireClient();
  const ideas = await db.idea.findMany({ where: { clientId: user.client.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHead title="Ideas" sub="Tell us what you want. Our AI helper writes a brief and a first price at once." />
      <div className="grid gap-5 lg:grid-cols-2">
        <IdeaForm />
        <div className="grid content-start gap-3">
          {ideas.length === 0 && <Empty>Your ideas will show here.</Empty>}
          {ideas.map((i) => (
            <div key={i.id} className="card border-s-4 border-s-yellow">
              <div className="card-title"><span>{i.title}</span><span className={STATUS[i.status][0]}>{STATUS[i.status][1]}</span></div>
              <p className="whitespace-pre-line text-sm">{i.body}</p>
              {i.aiBrief && (
                <div className="mt-3 rounded-xl bg-teal-l p-3 text-sm">
                  <b className="text-teal-d">AI brief</b>
                  <p className="mt-1 whitespace-pre-line">{i.aiBrief}</p>
                </div>
              )}
              {i.reply && <div className="mt-3 rounded-xl bg-yellow-l p-3 text-sm"><b>Shoshi:</b> {i.reply}{i.quoteLowUsd ? <b className="num"> Quote {usd(i.quoteLowUsd)}–{usd(i.quoteHighUsd ?? i.quoteLowUsd)}</b> : null}</div>}
              <div className="mt-2 flex items-center gap-2 text-xs text-ink-2"><span className={i.side === "DEV" ? "pill-o" : "pill-t"}>{SIDE_LABEL[i.side]}</span>{dayFull(i.createdAt)}{i.projectId && <Link className="font-bold text-orange" href={`/portal/projects/${i.projectId}`}>Open project</Link>}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
