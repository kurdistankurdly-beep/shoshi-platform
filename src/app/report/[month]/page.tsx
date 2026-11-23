import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { monthReport } from "@/lib/report";
import { periodOf } from "@/lib/money";
import { PrintButton } from "@/app/invoice/[id]/PrintButton";

export const metadata = { title: "Monthly report", robots: { index: false } };

/* The owner's one-page month report (A4): money, sides, clients, invoices, projects and team. Print or save as PDF. */
export default async function Report({ params }: { params: Promise<{ month: string }> }) {
  await requireAdmin();
  const { month } = await params;
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) notFound();
  const y = Number(m[1]), m0 = Number(m[2]) - 1;
  const L = await getAdminT();
  const { t, dir } = L;
  const r = await monthReport(y, m0);
  const margin = r.total.income ? Math.round((r.total.profit / r.total.income) * 100) : 0;
  const change = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round((a / b - 1) * 100)}%` : "—");
  const prevMonth = periodOf(new Date(y, m0 - 1, 1)), nextMonth = periodOf(new Date(y, m0 + 1, 1));
  const isFuture = new Date(y, m0 + 1, 1) > new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const money = (v: number) => <span className="num" dir="ltr">{usd(v)}</span>;
  const [prevA, nextA] = dir === "rtl" ? ["→", "←"] : ["←", "→"];

  const Bars = ({ rows, color }: { rows: { name: string; amount: number }[]; color: string }) => {
    const max = Math.max(1, ...rows.map((x) => x.amount));
    return rows.length ? (
      <ul className="space-y-1.5">
        {rows.map((x) => (
          <li key={x.name} className="grid grid-cols-[7rem_1fr_5rem] items-center gap-2 text-xs">
            <span className="truncate">{t(x.name)}</span>
            <span className="h-2 rounded-full bg-panel"><i className={`block h-2 rounded-full ${color}`} style={{ width: `${(x.amount / max) * 100}%` }} /></span>
            <span className="text-end font-semibold">{money(x.amount)}</span>
          </li>
        ))}
      </ul>
    ) : <p className="text-xs text-ink-2">—</p>;
  };

  return (
    <div dir={dir} className="min-h-screen bg-panel py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center gap-2 px-4 print:hidden">
        <a href="/admin/finance" className="btn-ghost btn-sm">{prevA} {t("Back")}</a>
        <a href={`/report/${prevMonth}`} className="btn-ghost btn-sm" aria-label={t("Previous month")}>{prevA}</a>
        {!isFuture && <a href={`/report/${nextMonth}`} className="btn-ghost btn-sm" aria-label={t("Next month")}>{nextA}</a>}
        <span className="ms-auto" />
        <PrintButton label={t("Print or save PDF")} />
      </div>
      <article className="relative mx-auto min-h-[297mm] max-w-[210mm] overflow-hidden bg-white p-[12mm] text-sm print:min-h-0 shadow-xl print:shadow-none">
        <i className="absolute inset-y-0 start-0 w-2 bg-teal" /><i className="absolute inset-y-0 end-0 w-2 bg-orange" />
        <header className="flex items-start justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-color.png" alt="Shoshi" className="h-14" />
          <div className="text-end">
            <h1 className="text-[28px] font-black tracking-tight">{t("Monthly report")}</h1>
            <div className="text-lg font-bold text-orange-d">{L.month(new Date(y, m0, 1))}</div>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-4 gap-3">
          {[
            [t("Income"), r.total.income, change(r.total.income, r.prev.income), "border-t-teal"],
            [t("Costs"), r.total.cost, change(r.total.cost, r.prev.cost), "border-t-orange"],
            [t("Profit"), r.total.profit, change(r.total.profit, r.prev.profit), "border-t-yellow"],
          ].map(([label, v, d, b]) => (
            <div key={label as string} className={`rounded-xl border border-line border-t-4 ${b} p-3`}>
              <div className="text-xs font-bold text-ink-2">{label}</div>
              <div className="text-2xl font-black">{money(v as number)}</div>
              <div className="text-xs text-ink-2">{t("{p} vs last month", { p: d as string })}</div>
            </div>
          ))}
          <div className="rounded-xl border border-line border-t-4 border-t-ink p-3">
            <div className="text-xs font-bold text-ink-2">{t("Profit margin")}</div>
            <div className="num text-2xl font-black">{margin}%</div>
            <div className="text-xs text-ink-2">{t("Target {p}%", { p: 40 })}</div>
          </div>
        </section>

        <section className="mt-4">
          <h2 className="mb-2 text-base font-black">{t("By side")}</h2>
          <table className="w-full text-xs">
            <thead><tr className="border-b-2 border-ink text-ink-2"><th className="py-1 text-start">{t("Side")}</th><th className="text-end">{t("Income")}</th><th className="text-end">{t("Costs")}</th><th className="text-end">{t("Profit")}</th></tr></thead>
            <tbody>
              {(["PRODUCTION", "DEV"] as const).map((s) => (
                <tr key={s} className="border-b border-line">
                  <td className="py-1 font-bold">{t(s === "DEV" ? "Dev" : "Production")}</td>
                  <td className="text-end">{money(r.sides[s].income)}</td><td className="text-end">{money(r.sides[s].cost)}</td>
                  <td className={`text-end font-bold ${r.sides[s].profit < 0 ? "text-bad" : ""}`}>{money(r.sides[s].profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[11px] text-ink-2">{t("Shared costs (rent, software, marketing) are split half and half.")}</p>
        </section>

        <section className="mt-4 grid grid-cols-2 gap-6">
          <div><h2 className="mb-2 text-base font-black">{t("Income by type")}</h2><Bars rows={r.incomeBy} color="bg-teal" /></div>
          <div><h2 className="mb-2 text-base font-black">{t("Costs by type")}</h2><Bars rows={r.costBy} color="bg-orange" /></div>
        </section>

        <section className="mt-4 grid grid-cols-2 gap-6">
          <div>
            <h2 className="mb-2 text-base font-black">{t("Top clients")}</h2>
            {r.clients.length ? (
              <ol className="space-y-1 text-xs">{r.clients.map((c, i) => <li key={c.name} className="flex justify-between border-b border-line py-1"><span className="inline-flex gap-2"><b className="num text-ink-2">{i + 1}</b><span>{c.name}</span></span>{money(c.amount)}</li>)}</ol>
            ) : <p className="text-xs text-ink-2">—</p>}
          </div>
          <div>
            <h2 className="mb-2 text-base font-black">{t("Invoices")}</h2>
            <p className="text-xs">{t("{n} invoices sent this month, {amount} in total.", { n: r.invoices.issued, amount: usd(r.invoices.issuedUsd) })}</p>
            <p className="mt-1 text-xs font-semibold">{t("Still to collect: {amount}", { amount: usd(r.invoices.outstanding.reduce((a, i) => a + i.amount, 0)) })}</p>
            <ul className="mt-1 space-y-0.5 text-xs text-ink-2">
              {r.invoices.outstanding.slice(0, 6).map((i) => <li key={i.number} className="flex justify-between"><span><span className="num">{i.number}</span> · {i.client}{i.late && <b className="ms-1 text-bad">· {t("late")}</b>}</span>{money(i.amount)}</li>)}
            </ul>
          </div>
        </section>

        <section className="mt-4">
          <h2 className="mb-2 text-base font-black">{t("Projects")}</h2>
          <p className="text-xs text-ink-2">{t("{a} delivered, {b} started, {c} posts published.", { a: r.delivered.length, b: r.started, c: r.published })}</p>
          {r.delivered.length > 0 && (
            <table className="mt-2 w-full text-xs">
              <thead><tr className="border-b-2 border-ink text-ink-2"><th className="py-1 text-start">{t("Project")}</th><th className="text-start">{t("Client")}</th><th className="text-end">{t("Price")}</th><th className="text-end">{t("Profit")}</th></tr></thead>
              <tbody>
                {r.delivered.map((p) => (
                  <tr key={p.code} className="border-b border-line">
                    <td className="py-1"><span className="inline-flex gap-1.5"><span className="num text-ink-2">{p.code}</span><span>{p.title}</span></span></td><td>{p.client}</td>
                    <td className="text-end">{money(p.price)}</td>
                    <td className={`text-end font-bold ${p.profit < 0 ? "text-bad" : ""}`}>{money(p.profit)}{p.margin != null && <span className="num ms-1 font-normal text-ink-2">({p.margin}%)</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="mt-4">
          <h2 className="mb-2 text-base font-black">{t("Team")}</h2>
          <table className="w-full text-xs">
            <thead><tr className="border-b-2 border-ink text-ink-2"><th className="py-1 text-start">{t("Name")}</th><th className="text-end">{t("Hours")}</th><th className="text-end">{t("Tasks done")}</th><th className="text-end">{t("On time")}</th><th className="text-end">{t("Time cost")}</th></tr></thead>
            <tbody>
              {r.team.map((u) => (
                <tr key={u.name} className="border-b border-line">
                  <td className="py-1 font-semibold">{u.name}</td>
                  <td className="num text-end">{(u.minutes / 60).toFixed(1)}</td>
                  <td className="num text-end">{u.done}</td>
                  <td className="num text-end">{u.done ? `${Math.round((u.onTime / u.done) * 100)}%` : "—"}</td>
                  <td className="text-end">{money(Math.round(u.cost))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="mt-4 flex justify-between border-t border-line pt-2 text-[10px] text-ink-2">
          <span>{t("Shoshi Production and Dev")}</span>
          <span className="num">{L.dayFull(new Date())}</span>
        </footer>
      </article>
    </div>
  );
}
