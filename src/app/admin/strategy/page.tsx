import Link from "next/link";
import type { Side, LeadStage } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { createGoal, createLead, createPlanItem, leadToProject, moveLead, setLeadFollowUp, togglePlanItem, updateGoal } from "@/app/actions/admin";
import { followUpState } from "@/lib/leads";
import { AUTO_METRICS, isAuto, quarterOf } from "@/lib/goals";
import { refreshAutoGoals } from "@/lib/goals-auto";
import { dayKey } from "@/lib/shoots";
import { GOAL_STATUS_LABEL, LEAD_STAGE_LABEL, SIDE_LABEL } from "@/lib/constants";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";
import { projectProfits } from "@/lib/finance";
import { serviceMix } from "@/lib/service-mix";
import { sourceStats } from "@/lib/lead-sources";
import { SERVICES } from "@/lib/constants";

const LEVEL: Record<string, string> = { low: k("Low"), medium: k("Medium"), high: k("High") };

export const metadata = { title: "Strategy and sales" };
const STAGES: LeadStage[] = ["NEW", "QUOTE_SENT", "NEGOTIATING", "WON", "LOST"];
const GPILL: Record<string, string> = { ON_TRACK: "pill-g", AT_RISK: "pill-y", BEHIND: "pill-r", DONE: "pill-t" };

export default async function Strategy() {
  const user = await requireStaff();
  const L = await getAdminT();
  const { t } = L;
  const admin = ADMIN_ROLES.includes(user.role);
  const mix = admin ? serviceMix(await projectProfits()) : [];
  await refreshAutoGoals();
  const [goals, leads, plan, staff] = await Promise.all([
    db.goal.findMany({ include: { owner: true }, orderBy: [{ quarter: "desc" }, { createdAt: "asc" }] }),
    db.lead.findMany({ orderBy: { updatedAt: "desc" } }),
    db.planItem.findMany({ orderBy: [{ done: "asc" }, { date: "asc" }] }),
    db.user.findMany({ where: { role: { not: "CLIENT" }, active: true } }),
  ]);
  const quarter = goals[0]?.quarter ?? quarterOf(new Date());
  const sources = admin ? sourceStats(leads) : [];
  const val = (g: { unit: string | null }, v: number) => (g.unit === "$" ? usd(v) : `${v}${g.unit === "%" ? "%" : ""}`);
  const open = leads.filter((l) => !["WON", "LOST"].includes(l.stage));
  const won = leads.filter((l) => l.stage === "WON");
  const winRate = leads.filter((l) => ["WON", "LOST"].includes(l.stage)).length ? Math.round((won.length / leads.filter((l) => ["WON", "LOST"].includes(l.stage)).length) * 100) : 0;
  const sideCard = (side: Side, border: string, barCls: string) => (
    <div className={`card border-t-[5px] ${border}`}>
      <div className="card-title">{t("Shoshi {side}", { side: t(SIDE_LABEL[side]) })} <span className={side === "DEV" ? "pill-o" : "pill-t"}>{quarter}</span></div>
      {goals.filter((g) => g.side === side).map((g) => (
        <div key={g.id} className="border-b border-line py-3">
          <div className="flex justify-between gap-3 text-sm font-bold"><span>{g.title}</span><span className="num shrink-0" dir="ltr">{val(g, g.current)} / {val(g, g.target)}{g.unit === "%" || g.unit === "$" ? "" : ` ${g.unit ?? ""}`}</span></div>
          <div className={`bar mt-1.5 ${barCls}`}><i style={{ width: `${Math.min(100, (g.current / g.target) * 100)}%` }} /></div>
          {isAuto(g.metric) ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className={GPILL[g.status]}>{t(GOAL_STATUS_LABEL[g.status])}</span>
              {g.owner && <span className="text-ink-2">{g.owner.name}</span>}
              <span className="pill-t ms-auto" title={t(AUTO_METRICS[g.metric].label)}>{t("Counts itself")}</span>
            </div>
          ) : (
          <form action={updateGoal} className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <input type="hidden" name="id" value={g.id} />
            <span className={GPILL[g.status]}>{t(GOAL_STATUS_LABEL[g.status])}</span>
            {g.owner && <span className="text-ink-2">{g.owner.name}</span>}
            <input name="current" type="number" step="any" defaultValue={g.current} className="input ms-auto w-20 px-2 py-1 text-xs" aria-label={t("Current value")} />
            <select name="status" defaultValue={g.status} className="input w-auto px-2 py-1 text-xs" aria-label={t("Status")}>{Object.entries(GOAL_STATUS_LABEL).map(([key, v]) => <option key={key} value={key}>{t(v)}</option>)}</select>
            <Submit className="btn-k btn-sm">{t("Update")}</Submit>
          </form>
          )}
        </div>
      ))}
    </div>
  );
  return (
    <>
      <PageHead title={admin ? t("Strategy and sales") : t("Goals")} sub={t("Goals for each side, the sales pipeline and the plan.")} />
      <div className="grid gap-5 md:grid-cols-2">
        {sideCard("PRODUCTION", "border-t-teal", "")}
        {sideCard("DEV", "border-t-orange", "o")}
      </div>

      {admin && mix.length > 0 && (
        <div className="card mt-5 overflow-x-auto" id="service-mix">
          <div className="card-title">{t("Which services pay best")} <span className="text-xs font-semibold text-ink-2">{t("All projects, profit after staff hours and extra costs")}</span></div>
          <table className="tbl">
            <thead><tr><th>{t("Service")}</th><th className="text-end">{t("Projects")}</th><th className="text-end">{t("Income")}</th><th className="text-end">{t("Profit")}</th><th className="text-end">{t("Margin")}</th><th className="text-end">{t("Profit per hour")}</th><th></th></tr></thead>
            <tbody>
              {mix.map((x) => (
                <tr key={x.service} data-service={x.service}>
                  <td><b>{t(SERVICES.find((s) => s.key === x.service)?.label ?? x.service)}</b> <span className={x.side === "DEV" ? "pill-o" : "pill-t"}>{t(SIDE_LABEL[x.side as Side])}</span></td>
                  <td className="num text-end">{x.projects}</td>
                  <td className="num text-end" dir="ltr">{usd(x.revenue)}</td>
                  <td className={`num text-end ${x.profit < 0 ? "text-bad" : ""}`} dir="ltr">{usd(x.profit)}</td>
                  <td className="num text-end">{x.revenue ? `${x.margin}%` : "—"}</td>
                  <td className="num text-end font-bold" dir="ltr">{x.perHour === null ? "—" : usd(x.perHour)}</td>
                  <td>{x.best ? <span className="pill-g">{t("Sell more of this")}</span> : x.weak ? <span className="pill-y">{t("Raise the price or cut hours")}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sources.length > 0 && (
        <div className="card mt-5 overflow-x-auto" id="lead-sources">
          <div className="card-title">{t("Where clients come from")} <span className="text-xs font-semibold text-ink-2">{t("Put marketing money where deals are won")}</span></div>
          <table className="tbl">
            <thead><tr><th>{t("Source")}</th><th className="text-end">{t("Leads")}</th><th className="text-end">{t("Won")}</th><th className="text-end">{t("Win rate")}</th><th className="text-end">{t("Won value")}</th><th className="text-end">{t("Still open")}</th></tr></thead>
            <tbody>
              {sources.map((x) => (
                <tr key={x.source} data-source={x.source}>
                  <td><b dir="auto">{t(x.source)}</b></td>
                  <td className="num text-end">{x.leads}</td>
                  <td className="num text-end">{x.won}</td>
                  <td className="num text-end">{x.winRate === null ? "—" : <span className={x.winRate >= 50 ? "pill-g" : x.winRate >= 25 ? "pill-y" : "pill-r"}>{x.winRate}%</span>}</td>
                  <td className="num text-end font-bold" dir="ltr">{usd(x.wonValue)}</td>
                  <td className="num text-end text-ink-2" dir="ltr">{x.open ? `${usd(x.openValue)} · ${x.open}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card mt-5" id="pipeline">
        <div className="card-title">{t("Sales pipeline")}
          <span className="text-xs font-semibold text-ink-2">{t("Open:")} <b className="num text-ink">{usd(open.reduce((a, l) => a + l.valueUsd, 0))}</b> · {t("Win rate {p}%", { p: winRate })}</span>
        </div>
        <div className="grid gap-3 overflow-x-auto md:grid-cols-5">
          {STAGES.map((st) => {
            const list = leads.filter((l) => l.stage === st).sort((a, b) => (a.nextAt?.getTime() ?? Infinity) - (b.nextAt?.getTime() ?? Infinity));
            return (
              <div key={st} className="min-w-44 rounded-xl bg-[#eaf0f2] p-2.5">
                <h4 className="mb-2 flex justify-between px-1 text-xs font-extrabold uppercase tracking-wide">{t(LEAD_STAGE_LABEL[st])}<span>{list.length}</span></h4>
                {list.map((l) => (
                  <div key={l.id} className="mb-2 rounded-lg bg-white p-2.5 text-sm">
                    <b className="block">{l.name}</b>
                    <span className="text-xs text-ink-2">{l.service} · <span className="num">{usd(l.valueUsd)}{l.monthly ? t("/mo") : ""}</span></span>
                    {l.phone && <a href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} target="_blank" className="block text-xs font-bold text-good">{l.phone}</a>}
                    {l.source && <span className="block text-[11px] text-ink-2">{l.source}</span>}
                    {l.rewardedAt && <span className="block text-[11px] font-semibold text-good">{t("Referrer thanked with points")}</span>}
                    {admin && l.stage !== "WON" && l.stage !== "LOST" && <Link href={`/admin/strategy/offer/${l.id}`} className="mt-1 block text-xs font-bold text-orange-d hover:underline">{t("Price offer")} →</Link>}
                    {admin && l.stage === "WON" && (l.projectId
                      ? <Link href={`/admin/projects/${l.projectId}`} className="mt-1 block text-xs font-bold text-teal-d hover:underline">{t("Open the project")} →</Link>
                      : l.clientId ? <Link href={`/admin/clients/${l.clientId}`} className="mt-1 block text-xs font-bold text-teal-d hover:underline">{t("Open the client")} →</Link>
                      : <form action={leadToProject} className="mt-1"><input type="hidden" name="id" value={l.id} /><Submit className="btn-o btn-sm w-full justify-center">{l.monthly ? t("Add as a client") : t("Start the project")}</Submit></form>)}
                    {(() => {
                      const f = followUpState(l.nextAt, new Date());
                      if (!f) return null;
                      return <span className={`mt-1 inline-block ${f === "late" ? "pill-r" : f === "today" ? "pill-o" : "pill-k"}`}>{f === "late" ? t("Follow-up late") : f === "today" ? t("Follow up today") : t("Follow up {d}", { d: L.day(l.nextAt!) })}</span>;
                    })()}
                    {!["WON", "LOST"].includes(l.stage) && (
                      <form action={setLeadFollowUp} className="mt-1.5 flex gap-1">
                        <input type="hidden" name="id" value={l.id} />
                        <input type="date" name="nextAt" defaultValue={l.nextAt ? dayKey(l.nextAt) : ""} className="input min-w-0 px-1.5 py-1 text-xs" aria-label={t("Next follow-up")} />
                        <button className="rounded-md border border-line px-2 text-xs font-bold">{t("Set")}</button>
                      </form>
                    )}
                    <form action={moveLead} className="mt-1.5 flex gap-1">
                      <input type="hidden" name="id" value={l.id} />
                      <select name="stage" defaultValue={l.stage} className="input px-1.5 py-1 text-xs" aria-label={t("Stage")}>{STAGES.map((s) => <option key={s} value={s}>{t(LEAD_STAGE_LABEL[s])}</option>)}</select>
                      <button className="rounded-md border border-line px-2 text-xs font-bold">{t("Move")}</button>
                    </form>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <form action={createLead} id="new-lead" className="scroll-mt-24 target:ring-2 target:ring-orange mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-3 lg:grid-cols-7">
          <input name="name" className="input" placeholder={t("Name or company")} aria-label={t("Name or company")} required />
          <input name="phone" className="input" placeholder={t("Phone")} aria-label={t("Phone")} />
          <select name="side" className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option><option value="BOTH">{t("Both")}</option></select>
          <input name="service" className="input" placeholder={t("Service")} aria-label={t("Service")} />
          <input name="valueUsd" type="number" className="input" placeholder={t("Value USD")} aria-label={t("Value USD")} />
          <input name="source" className="input" placeholder={t("Source")} aria-label={t("Source")} />
          <div className="flex items-center gap-2"><label className="flex items-center gap-1 text-xs font-bold"><input type="checkbox" name="monthly" /> {t("Monthly")}</label><Submit>{t("Add lead")}</Submit></div>
        </form>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {[["campaign", t("Marketing calendar")], ["milestone", t("Milestones")], ["risk", t("Risks to watch")], ["idea", t("Ideas board")]].map(([kind, title]) => (
          <div key={kind} className="card">
            <div className="card-title">{title}</div>
            {plan.filter((p) => p.kind === kind).map((p) => (
              <form key={p.id} action={togglePlanItem} className="flex items-center gap-2 border-b border-line py-2 text-sm">
                <input type="hidden" name="id" value={p.id} />
                {admin && <button className={`h-4 w-4 shrink-0 rounded border-2 ${p.done ? "border-teal bg-teal" : "border-line"}`} aria-label={t("Toggle done")} />}
                {p.level ? <span className={p.level === "high" ? "pill-r" : p.level === "medium" ? "pill-y" : "pill-k"}>{t(LEVEL[p.level] ?? p.level)}</span> : p.date ? <span className={p.side === "DEV" ? "pill-o" : p.side === "BOTH" ? "pill-y" : "pill-t"}>{L.day(p.date)}</span> : <span className="pill-k">{t(SIDE_LABEL[p.side])}</span>}
                <span className={p.done ? "text-ink-2 line-through" : ""}>{p.title}</span>
              </form>
            ))}
          </div>
        ))}
      </div>

      {admin && (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <form action={createGoal} className="card">
            <div className="card-title">{t("New goal")}</div>
            <input name="title" className="input" placeholder={t("Goal")} aria-label={t("Goal")} required />
            <select name="metric" className="input mt-2" aria-label={t("How it is counted")}>
              <option value="">{t("Counted by hand")}</option>
              {(Object.keys(AUTO_METRICS) as (keyof typeof AUTO_METRICS)[]).map((m) => <option key={m} value={m}>{t("Counts itself: {what}", { what: t(AUTO_METRICS[m].label) })}</option>)}
            </select>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <select name="side" className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option></select>
              <input name="quarter" className="input" defaultValue={quarter} aria-label={t("Quarter")} />
              <select name="ownerId" className="input" aria-label={t("Owner")}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <input name="target" type="number" step="any" className="input" placeholder={t("Target")} aria-label={t("Target")} required />
              <input name="current" type="number" step="any" className="input" placeholder={t("Now")} aria-label={t("Now")} />
              <input name="unit" className="input" placeholder={t("Unit (%, clients)")} aria-label={t("Unit (%, clients)")} />
            </div>
            <div className="mt-3"><Submit>{t("Add goal")}</Submit></div>
          </form>
          <form action={createPlanItem} className="card">
            <div className="card-title">{t("Add to plan")}</div>
            <input name="title" className="input" placeholder={t("Campaign, milestone, risk or idea")} aria-label={t("Title")} required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select name="kind" className="input" aria-label={t("Type")}><option value="campaign">{t("Campaign")}</option><option value="milestone">{t("Milestone")}</option><option value="risk">{t("Risk")}</option><option value="idea">{t("Idea")}</option></select>
              <select name="side" className="input" aria-label={t("Side")}><option value="BOTH">{t("Both")}</option><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option></select>
              <input name="date" type="date" className="input" aria-label={t("Date")} />
              <select name="level" className="input" aria-label={t("Risk level")}><option value="">{t("No level")}</option><option value="low">{t("Low")}</option><option value="medium">{t("Medium")}</option><option value="high">{t("High")}</option></select>
            </div>
            <div className="mt-3"><Submit>{t("Add")}</Submit></div>
          </form>
        </div>
      )}
    </>
  );
}
