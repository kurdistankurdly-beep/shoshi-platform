import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Kpi } from "@/components/app/Charts";
import { Submit } from "@/components/app/Submit";
import { saveMoneySettingsForm } from "@/app/actions/admin";
import { ageing, cashFlow, invoiceBalance, profitAndLoss, TERMS } from "@/lib/invoice-math";
import { moneySettings } from "@/lib/money-settings";
import { iqd, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { periodOf } from "@/lib/money";
import { GLOSSARY } from "@/lib/glossary";
import { PrintButton } from "@/app/invoice/[id]/PrintButton";

export const metadata = { title: "Statements" };
type Span = "month" | "quarter" | "year";

/** The period shown: a month, a quarter or a year, ending on or before the chosen month. */
function range(span: Span, at: string) {
  const [y, m] = /^\d{4}-\d{2}$/.test(at) ? at.split("-").map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1];
  if (span === "year") return { from: new Date(y, 0, 1), to: new Date(y + 1, 0, 1) };
  if (span === "quarter") { const q = Math.floor((m - 1) / 3) * 3; return { from: new Date(y, q, 1), to: new Date(y, q + 3, 1) }; }
  return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) };
}

export default async function Statements({ searchParams }: { searchParams: Promise<{ span?: string; at?: string; cur?: string }> }) {
  const me = await requireAdmin();
  const A = await getAdminT();
  const { t, day } = A;
  const sp = await searchParams;
  const span: Span = sp.span === "quarter" || sp.span === "year" ? sp.span : "month";
  const at = sp.at && /^\d{4}-\d{2}$/.test(sp.at) ? sp.at : periodOf(new Date());
  const showIqd = sp.cur === "iqd";
  const m = (v: number) => (showIqd ? iqd(v) : usd(v));
  const { from, to } = range(span, at);
  const now = new Date();
  const set = await moneySettings();
  const open = new Date(set.openingDate);
  const startFlows = from > open ? from : open;

  const [tx, before, drawsBefore, draws, invoices, gear, payroll, issued] = await Promise.all([
    db.transaction.findMany({ where: { date: { gte: from, lt: to } } }),
    db.transaction.groupBy({ by: ["type"], where: { date: { gte: open, lt: startFlows } }, _sum: { amountUsd: true } }),
    db.ownerDraw.aggregate({ where: { date: { gte: open, lt: startFlows } }, _sum: { amountUsd: true } }),
    db.ownerDraw.aggregate({ where: { date: { gte: startFlows, lt: to } }, _sum: { amountUsd: true } }),
    db.invoice.findMany({ where: { status: { notIn: ["CANCELLED", "DRAFT"] } }, include: { client: true, payments: true } }),
    db.equipment.aggregate({ _sum: { valueUsd: true } }),
    db.user.findMany({ where: { active: true, role: { notIn: ["CLIENT", "OWNER"] }, monthlySalary: { gt: 0 } }, include: { salaryPayments: { where: { period: periodOf(now) } } } }),
    db.invoice.findMany({ where: { status: { notIn: ["CANCELLED", "DRAFT"] }, issuedAt: { gte: from, lt: to } } }),
  ]);
  const pl = profitAndLoss(tx);
  const during = tx.filter((x) => x.date >= startFlows);
  const sum = (list: { type: string; amountUsd: number }[], type: string) => list.filter((x) => x.type === type).reduce((a, x) => a + x.amountUsd, 0);
  const cash = cashFlow(
    set.openingCash,
    { inUsd: before.find((x) => x.type === "INCOME")?._sum.amountUsd ?? 0, outUsd: before.find((x) => x.type === "EXPENSE")?._sum.amountUsd ?? 0, drawn: drawsBefore._sum.amountUsd ?? 0 },
    { inUsd: sum(during, "INCOME"), outUsd: sum(during, "EXPENSE"), drawn: draws._sum.amountUsd ?? 0 },
  );

  // Who owes what today, and how late it is.
  const owed = invoices.map((i) => ({ i, b: invoiceBalance(i, i.payments) })).filter((x) => x.b.due > 0);
  const ages = ageing(owed.map((x) => ({ dueUsd: x.b.due, dueAt: x.i.dueAt })), now);
  const receivable = owed.reduce((a, x) => a + x.b.due, 0);
  const byClient = [...owed.reduce((map, x) => {
    const r = map.get(x.i.client.company) ?? [0, 0, 0, 0, 0];
    const late = Math.floor((now.getTime() - x.i.dueAt.getTime()) / 864e5);
    r[late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4] += x.b.due;
    return map.set(x.i.client.company, r);
  }, new Map<string, number[]>()).entries()].sort((a, b) => b[1].reduce((s, v) => s + v, 0) - a[1].reduce((s, v) => s + v, 0));
  const clientCredit = invoices.reduce((a, i) => a + invoiceBalance(i, i.payments).overpaid, 0);
  const salariesDue = payroll.filter((u) => !u.salaryPayments.length).reduce((a, u) => a + u.monthlySalary, 0);

  // Today's simple balance sheet: what the business has, what it still has to pay, and what is left for the owner.
  const todayCash = to > now ? cash.end : null;
  const assets = [[t("Cash and bank"), todayCash ?? 0], [t("Money clients owe (receivables)"), receivable], [t("Equipment (purchase value)"), gear._sum.valueUsd ?? 0]] as const;
  const liabilities = [[t("Salaries not paid yet this month"), salariesDue], [t("Client credit (paid too much)"), clientCredit]] as const;
  const totalAssets = assets.reduce((a, x) => a + x[1], 0), totalLiab = liabilities.reduce((a, x) => a + x[1], 0);

  const tax = issued.reduce((a, i) => {
    const sub = (i.items as { qty: number; priceUsd: number }[]).reduce((s, l) => s + l.qty * l.priceUsd, 0) - i.discountUsd;
    return i.taxPct > 0 ? { taxable: a.taxable + sub, tax: a.tax + Math.round((sub * i.taxPct) / 100), n: a.n + 1 } : a;
  }, { taxable: 0, tax: 0, n: 0 });
  const discounts = issued.reduce((a, i) => a + i.discountUsd, 0);

  const label = span === "year" ? String(from.getFullYear()) : span === "quarter" ? t("Q{q} {y}", { q: Math.floor(from.getMonth() / 3) + 1, y: from.getFullYear() }) : A.month(from);
  const shift = (n: number) => { const d = new Date(from.getFullYear(), from.getMonth() + n * (span === "year" ? 12 : span === "quarter" ? 3 : 1), 1); return periodOf(d); };
  const q = (o: Record<string, string | undefined>) => `/admin/finance/statements?${new URLSearchParams(Object.entries({ span, at, cur: sp.cur, ...o }).filter(([, v]) => v) as [string, string][])}`;
  const toggle = (on: boolean) => `rounded-full px-3.5 py-1.5 text-sm font-bold ${on ? "bg-ink text-white" : ""}`;
  const Row = ({ k, v, strong, minus, indent, count }: { k: string; v: number; strong?: boolean; minus?: boolean; indent?: boolean; count?: boolean }) => (
    <div className={`flex justify-between gap-4 py-1.5 ${strong ? "border-t-2 border-ink font-extrabold" : "border-t border-line"} ${indent ? "ps-4 text-sm text-ink-2" : ""}`}>
      <span className="first-letter:uppercase">{k}</span>
      <span className={`num ${v < 0 ? "text-bad" : ""}`} dir="ltr">{count ? v : `${minus && v > 0 ? "−" : ""}${m(v)}`}</span>
    </div>
  );

  return (
    <>
      <PageHead title={t("Statements")} sub={<>{label} · <Link href="/admin/finance" className="font-semibold text-teal-d hover:underline">{t("Money and profit")}</Link></>}>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-1">
          <Link className={toggle(span === "month")} href={q({ span: "month" })}>{t("Month")}</Link>
          <Link className={toggle(span === "quarter")} href={q({ span: "quarter" })}>{t("Quarter")}</Link>
          <Link className={toggle(span === "year")} href={q({ span: "year" })}>{t("Year")}</Link>
        </div>
        <div className="inline-flex items-center gap-1">
          <Link className="btn-ghost btn-sm" href={q({ at: shift(-1) })} aria-label={t("Earlier")}>{A.dir === "rtl" ? "→" : "←"}</Link>
          <Link className="btn-ghost btn-sm" href={q({ at: shift(1) })} aria-label={t("Later")}>{A.dir === "rtl" ? "←" : "→"}</Link>
        </div>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-1">
          <Link className={toggle(!showIqd)} href={q({ cur: undefined })}>USD</Link>
          <Link className={toggle(showIqd)} href={q({ cur: "iqd" })}>IQD</Link>
        </div>
        <PrintButton label={t("Print")} />
      </PageHead>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t("Net sales")} value={m(pl.netRevenue)} />
        <Kpi label={t("Gross profit")} value={m(pl.grossProfit)} delta={t("{p}% gross margin", { p: pl.grossMargin })} good={pl.grossProfit >= 0} accent="border-t-orange" />
        <Kpi label={t("Net profit")} value={m(pl.netProfit)} delta={t("{p}% net margin", { p: pl.netMargin })} good={pl.netProfit >= 0} accent="border-t-yellow" />
        <Kpi label={t("Cash at the end")} value={m(cash.end)} delta={t("{a} change", { a: `${cash.change >= 0 ? "+" : ""}${m(cash.change)}` })} good={cash.change >= 0} accent="border-t-ink" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card" id="pnl">
          <div className="card-title">{t("Profit and loss")} <span className="text-xs font-semibold text-ink-2">{label}</span></div>
          {pl.revenue.map((r) => <Row key={r.category} k={t(r.category)} v={r.amount} indent />)}
          <Row k={t("Sales")} v={pl.gross} />
          {pl.refunds > 0 && <Row k={t("Refunds")} v={pl.refunds} minus />}
          <Row k={t("Net sales")} v={pl.netRevenue} strong />
          {pl.direct.map((r) => <Row key={r.category} k={t(r.category)} v={r.amount} indent />)}
          <Row k={t("Cost of sales (direct costs)")} v={pl.directTotal} minus />
          <Row k={t("Gross profit")} v={pl.grossProfit} strong />
          {pl.overhead.map((r) => <Row key={r.category} k={t(r.category)} v={r.amount} indent />)}
          <Row k={t("Running costs (overheads)")} v={pl.overheadTotal} minus />
          <Row k={t("Net profit")} v={pl.netProfit} strong />
          <p className="mt-2 text-xs text-ink-2">{t("Direct costs are salaries, freelancers, equipment and transport. Money the owner takes out is not a cost.")}</p>
        </section>

        <div className="grid content-start gap-5">
          <section className="card" id="cashflow">
            <div className="card-title">{t("Cash flow")} <span className="text-xs font-semibold text-ink-2">{label}</span></div>
            <Row k={t("Cash at the start")} v={cash.start} />
            <Row k={t("Money in")} v={cash.moneyIn} indent />
            <Row k={t("Money out")} v={cash.moneyOut} minus indent />
            <Row k={t("Owner took out (drawings)")} v={cash.drawn} minus indent />
            <Row k={t("Cash at the end")} v={cash.end} strong />
            <p className="mt-2 text-xs text-ink-2">{t("Starts from {a} on {d} (money settings below).", { a: m(set.openingCash), d: day(open) })}</p>
          </section>

          <section className="card" id="balance">
            <div className="card-title">{t("Balance sheet")} <span className="text-xs font-semibold text-ink-2">{t("today")}</span></div>
            {todayCash == null ? <p className="text-sm text-ink-2">{t("Open the current period to see today's balance sheet.")}</p> : (
              <>
                <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("What the business has (assets)")}</div>
                {assets.map(([k, v]) => <Row key={k} k={k} v={v} indent />)}
                <Row k={t("Total assets")} v={totalAssets} strong />
                <div className="mt-3 text-xs font-bold uppercase tracking-wide text-ink-2">{t("What it still has to pay (liabilities)")}</div>
                {liabilities.map(([k, v]) => <Row key={k} k={k} v={v} indent />)}
                <Row k={t("Total liabilities")} v={totalLiab} />
                <Row k={t("Owner's equity (what is left for you)")} v={totalAssets - totalLiab} strong />
              </>
            )}
          </section>
        </div>
      </div>

      <section className="card mt-5 overflow-x-auto" id="ageing">
        <div className="card-title">{t("Money owed by age")} <span className="text-xs font-semibold text-ink-2">{t("To collect:")} <b className="num text-ink">{m(receivable)}</b></span></div>
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ages.map((a, i) => (
            <div key={a.label} className={`rounded-xl border border-line p-3 ${i >= 3 && a.amount ? "border-bad bg-bad-l" : i >= 1 && a.amount ? "bg-yellow-l" : "bg-white"}`}>
              <div className="text-xs font-bold text-ink-2">{t(a.label)}</div>
              <div className="num text-lg font-black">{m(a.amount)}</div>
              <div className="text-xs text-ink-2">{t("{n} invoices", { n: a.count })}</div>
            </div>
          ))}
        </div>
        {byClient.length > 0 && (
          <table className="tbl">
            <thead><tr><th>{t("Client")}</th>{ages.map((a) => <th key={a.label} className="text-end">{t(a.label)}</th>)}<th className="text-end">{t("Total")}</th></tr></thead>
            <tbody>
              {byClient.map(([c, r]) => (
                <tr key={c}><td className="font-semibold">{c}</td>{r.map((v, i) => <td key={i} className={`num text-end ${v && i >= 2 ? "font-bold text-bad" : ""}`}>{v ? m(v) : "—"}</td>)}<td className="num text-end font-extrabold">{m(r.reduce((s, v) => s + v, 0))}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card" id="tax">
          <div className="card-title">{t("Tax and discounts")} <span className="text-xs font-semibold text-ink-2">{label}</span></div>
          <Row k={t("Invoices with tax")} v={tax.n} count />
          <Row k={t("Taxable amount")} v={tax.taxable} />
          <Row k={t("Tax on invoices")} v={tax.tax} strong />
          <Row k={t("Discounts given")} v={discounts} />
          <p className="mt-2 text-xs text-ink-2">{t("Tax is added only when an invoice has a tax rate. Ask your accountant which rate applies to you.")}</p>
        </section>

        {me.role === "OWNER" ? (
          <form action={saveMoneySettingsForm} className="card" id="money-settings">
            <div className="card-title">{t("Money settings")}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-ink-2">{t("Cash in the bank on the start day ($)")}<input name="openingCash" type="number" defaultValue={set.openingCash} className="input mt-1" dir="ltr" /></label>
              <label className="text-xs font-semibold text-ink-2">{t("Start day")}<input name="openingDate" type="date" defaultValue={set.openingDate} className="input mt-1" /></label>
              <label className="text-xs font-semibold text-ink-2">{t("Usual tax on invoices (%)")}<input name="taxPct" type="number" min="0" max="100" step="0.5" defaultValue={set.taxPct} className="input mt-1" dir="ltr" /></label>
              <label className="text-xs font-semibold text-ink-2">{t("Usual payment terms")}
                <select name="termsDays" defaultValue={String(set.termsDays)} className="input mt-1">{[...new Set([...TERMS, set.termsDays])].sort((x, y) => x - y).map((d) => <option key={d} value={d}>{d === 0 ? t("Due on receipt") : t("{n} days", { n: d })}</option>)}</select>
              </label>
              <label className="text-xs font-semibold text-ink-2">{t("Late fee per month (%)")}<input name="lateFeePct" type="number" min="0" max="20" step="0.5" defaultValue={set.lateFeePct} className="input mt-1" dir="ltr" /></label>
              <label className="text-xs font-semibold text-ink-2 sm:col-span-2">{t("Note on every invoice (bank details)")}<textarea name="bankNote" maxLength={300} defaultValue={set.bankNote} className="input mt-1 min-h-14" /></label>
            </div>
            <div className="mt-3"><Submit className="btn-o btn-sm">{t("Save settings")}</Submit></div>
          </form>
        ) : <div />}
      </div>

      <details className="card mt-5" id="glossary">
        <summary className="cursor-pointer text-base font-extrabold">{t("Money words explained")}</summary>
        <dl className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map(([term, what]) => (
            <div key={term} className="border-t border-line pt-2">
              <dt className="font-bold">{t(term)}</dt>
              <dd className="text-sm text-ink-2">{t(what)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  );
}
