import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Kpi, MoneyChart } from "@/components/app/Charts";
import { Submit } from "@/components/app/Submit";
import { addOwnerDraw, deleteOwnerDraw, addTransaction, saveBudgets, saveRecurring, toggleRecurring, deleteRecurring, billPackages, createInvoice, deleteTransaction, recordSalaries, setInvoiceStatus, recordPayment } from "@/app/actions/admin";
import { periodOf, salarySide, sideShare } from "@/lib/money";
import { forecast } from "@/lib/forecast";
import { budgetState } from "@/lib/budget";
import { monthlyTotal, periodKey } from "@/lib/recurring";
import { ownerPay } from "@/lib/owner-pay";
import { costBreakdown, monthly, projectProfits, type SideFilter } from "@/lib/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, INVOICE_STATUS_LABEL, PAYMENT_METHODS, SIDE_LABEL } from "@/lib/constants";
import { iqd, usd } from "@/lib/format";
import { invoiceBalance, lateFee, TERMS } from "@/lib/invoice-math";
import { moneySettings } from "@/lib/money-settings";
import { getAdminT } from "@/lib/admin-i18n";

export const metadata = { title: "Money and profit" };
const PILL: Record<string, string> = { PAID: "pill-g", OVERDUE: "pill-r", SENT: "pill-y", DRAFT: "pill-k", CANCELLED: "pill-k" };

export default async function Finance({ searchParams }: { searchParams: Promise<{ side?: string; cur?: string }> }) {
  const me = await requireAdmin();
  const A = await getAdminT();
  const { t, day, hours } = A;
  const sp = await searchParams;
  const side: SideFilter = sp.side === "prod" ? "PRODUCTION" : sp.side === "dev" ? "DEV" : "ALL";
  const showIqd = sp.cur === "iqd";
  const m = (v: number) => (showIqd ? iqd(v) : usd(v));
  const budgets = new Map((await db.budget.findMany()).map((b) => [b.category, b.limitUsd]));
  const bills = await db.recurringCost.findMany({ orderBy: [{ active: "desc" }, { day: "asc" }] });
  const thisPeriod = periodKey(new Date());
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const owner = me.role === "OWNER";
  const [yearSums, draws, pastCosts] = owner ? await Promise.all([
    db.transaction.groupBy({ by: ["type"], where: { date: { gte: yearStart } }, _sum: { amountUsd: true } }),
    db.ownerDraw.findMany({ where: { date: { gte: yearStart } }, orderBy: { date: "desc" } }),
    monthly(4, "ALL").then((r) => r.slice(0, 3).map((x) => x.cost)),
  ]) : [[], [], []];
  const pay = ownerPay({
    incomeYear: yearSums.find((x) => x.type === "INCOME")?._sum.amountUsd ?? 0, costYear: yearSums.find((x) => x.type === "EXPENSE")?._sum.amountUsd ?? 0,
    drawsYear: draws.reduce((a, d) => a + d.amountUsd, 0), pastMonthCosts: pastCosts,
  });
  const [raw, costs, profits, invoices, recent, clients, projects] = await Promise.all([
    monthly(6, side),
    costBreakdown(side),
    projectProfits(side === "ALL" ? {} : { side }),
    db.invoice.findMany({ where: { status: { not: "CANCELLED" } }, include: { client: true, payments: true }, orderBy: [{ status: "asc" }, { dueAt: "asc" }], take: 30 }),
    db.transaction.findMany({ orderBy: { date: "desc" }, take: 15, include: { project: true, receipt: { select: { id: true } } } }),
    db.client.findMany({ orderBy: { company: "asc" } }),
    db.project.findMany({ where: { status: { not: "CANCELLED" } }, orderBy: { createdAt: "desc" } }),
  ]);
  const period = periodOf(new Date());
  const monthEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const [subs, payroll] = await Promise.all([
    db.subscription.findMany({ where: { active: true, startDate: { lt: monthEnd } }, include: { invoices: { where: { period } }, package: true, client: true } }),
    db.user.findMany({ where: { active: true, role: { notIn: ["CLIENT", "OWNER"] }, monthlySalary: { gt: 0 } }, include: { salaryPayments: { where: { period } } } }),
  ]);
  // Next 3 months: running packages, unpaid invoices, salaries and the usual other costs of the last 3 full months.
  const now = new Date();
  const threeAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1), monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [running, unpaid, otherTx] = await Promise.all([
    db.subscription.findMany({ where: { active: true }, include: { package: { select: { side: true } } } }),
    db.invoice.findMany({ where: { status: { in: ["SENT", "OVERDUE"] } }, include: { project: { select: { side: true } }, subscription: { include: { package: { select: { side: true } } } } } }),
    db.transaction.findMany({ where: { type: "EXPENSE", category: { not: "salaries" }, date: { gte: threeAgo, lt: monthStart } } }),
  ]);
  const pastOther = [0, 1, 2].map((i) => otherTx.filter((x) => x.date.getMonth() === new Date(now.getFullYear(), now.getMonth() - 3 + i, 1).getMonth()).reduce((a, x) => a + sideShare(x.amountUsd, x.side, side), 0));
  const ahead = forecast({
    now, side,
    packages: running.map((x) => ({ priceUsd: x.priceUsd, side: x.package.side, endDate: x.endDate })),
    // A package bill that is not late yet is the same money as the package itself, so it is not counted twice.
    invoices: unpaid.filter((i) => !i.subscriptionId || i.dueAt < now).map((i) => ({ totalUsd: i.totalUsd, dueAt: i.dueAt, side: i.project?.side ?? i.subscription?.package.side ?? "BOTH" })),
    salaries: payroll.map((u) => ({ amountUsd: u.monthlySalary, side: salarySide(u.role) })),
    pastOtherCosts: pastOther,
  });
  const toBill = subs.filter((x) => !x.invoices.length);
  const unpaidStaff = payroll.filter((u) => !u.salaryPayments.length);
  const rows = raw.map((r) => { const [y, mo] = r.key.split("-").map(Number); return { ...r, label: A.month(new Date(y, mo, 1), "short", false) }; });
  const L = rows.length - 1, cur = rows[L], prev = rows[L - 1];
  const delta = (a: number, b: number) => (b ? t("{p}% vs last month", { p: `${a >= b ? "+" : ""}${Math.round((a / b - 1) * 100)}` }) : "");
  const margin = cur.income ? Math.round((cur.profit / cur.income) * 100) : 0;
  const set = await moneySettings();
  const bal = new Map(invoices.map((i) => [i.id, invoiceBalance(i, i.payments)]));
  const toCollect = invoices.reduce((a, i) => a + (bal.get(i.id)?.due ?? 0), 0);
  const maxCost = Math.max(1, ...costs.map((c) => c.amount));
  // Limits are for the whole company, so they only show when both sides are shown.
  const costRows = [...costs, ...(side === "ALL" ? [...budgets.keys()].filter((c) => !costs.some((x) => x.category === c)).map((category) => ({ category, amount: 0 })) : [])]
    .map((c) => { const limit = side === "ALL" ? budgets.get(c.category) ?? null : null; return { ...c, limit, b: budgetState(c.amount, limit) }; });
  const limited = costRows.filter((c) => c.limit);
  const q = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ side: sp.side, cur: sp.cur, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/admin/finance?${p}`;
  };
  const toggle = (on: boolean) => `rounded-full px-3.5 py-1.5 text-sm font-bold ${on ? "bg-ink text-white" : ""}`;

  return (
    <>
      <PageHead title={t("Money and profit")} sub={`${A.month(new Date())} · ${side === "ALL" ? t("all of Shoshi") : t(SIDE_LABEL[side])}`}>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-1">
          <Link className={toggle(!showIqd)} href={q({ cur: undefined })}>USD</Link>
          <Link className={toggle(showIqd)} href={q({ cur: "iqd" })}>IQD</Link>
        </div>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-1">
          <Link className={toggle(side === "ALL")} href={q({ side: undefined })}>{t("All")}</Link>
          <Link className={toggle(side === "PRODUCTION")} href={q({ side: "prod" })}>{t("Production")}</Link>
          <Link className={toggle(side === "DEV")} href={q({ side: "dev" })}>{t("Dev")}</Link>
        </div>
        <a href={`/report/${periodOf(new Date())}`} className="btn-k btn-sm">{t("Monthly report")}</a>
        <Link href="/admin/finance/statements" className="btn-k btn-sm">{t("Statements")}</Link>
        <details className="relative">
          <summary className="btn-ghost btn-sm cursor-pointer list-none">{t("Export CSV")}</summary>
          <div className="absolute end-0 z-20 mt-1 grid w-56 gap-1 rounded-2xl border border-line bg-white p-2 text-sm shadow-xl">
            <a className="rounded-lg px-3 py-2 hover:bg-panel" href="/admin/finance/export?type=transactions">{t("Income and expenses")}</a>
            <a className="rounded-lg px-3 py-2 hover:bg-panel" href="/admin/finance/export?type=invoices">{t("Invoices")}</a>
            <a className="rounded-lg px-3 py-2 hover:bg-panel" href="/admin/finance/export?type=payments">{t("Payments, refunds and credit notes")}</a>
            <a className="rounded-lg px-3 py-2 hover:bg-panel" href="/admin/finance/export?type=projects">{t("Profit per project")}</a>
          </div>
        </details>
      </PageHead>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t("Income this month")} value={m(cur.income)} delta={delta(cur.income, prev.income)} good={cur.income >= prev.income} />
        <Kpi label={t("Costs this month")} value={m(cur.cost)} delta={delta(cur.cost, prev.cost)} good={cur.cost <= prev.cost} accent="border-t-orange" />
        <Kpi label={t("Profit this month")} value={m(cur.profit)} delta={delta(cur.profit, prev.profit)} good={cur.profit >= prev.profit} accent="border-t-yellow" />
        <Kpi label={t("Profit margin")} value={`${margin}%`} delta={t("Target {p}%", { p: 40 })} good={margin >= 40} accent="border-t-ink" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="card">
          <div className="card-title">{t("Income and costs, last 6 months")}
            <span className="text-xs font-semibold text-ink-2"><span className="text-teal">■</span> {t("Income")} <span className="text-orange">■</span> {t("Costs")} <span>●</span> {t("Profit")}</span>
          </div>
          <MoneyChart rows={rows} labels={{ income: t("Income"), costs: t("Costs"), profit: t("Profit"), aria: t("Income and costs, last 6 months") }} />
        </div>
        <div className="card" id="budgets">
          <div className="card-title">{t("Where costs go this month")}
            {side === "ALL" && limited.some((c) => c.b.level === "over") && <span className="pill-r">{t("{n} over the limit", { n: limited.filter((c) => c.b.level === "over").length })}</span>}
          </div>
          {costRows.map((c, i) => (
            <div key={c.category} className="mb-3" data-level={c.b.level}>
              <div className="flex justify-between gap-2 text-sm font-semibold capitalize">
                <span>{t(c.category)} {c.b.level === "over" ? <span className="pill-r">{t("Over")}</span> : c.b.level === "near" ? <span className="pill-y">{t("Close")}</span> : null}</span>
                <span className="num">{m(c.amount)}{c.limit ? <span className="font-normal text-ink-2"> / {m(c.limit)}</span> : null}</span>
              </div>
              {c.limit
                ? <div className={`bar ${c.b.level === "over" ? "r" : c.b.level === "near" ? "y" : ""}`}><i style={{ width: `${Math.min(100, (c.amount / c.limit) * 100)}%` }} /></div>
                : <div className={`bar ${i % 2 ? "o" : ""}`}><i style={{ width: `${(c.amount / maxCost) * 100}%` }} /></div>}
              {c.b.level === "near" && c.b.pace > (c.limit ?? 0) && c.amount <= (c.limit ?? 0) * 0.8 && <p className="mt-1 text-xs text-ink-2">{t("At this pace: {a} by the end of the month", { a: m(c.b.pace) })}</p>}
            </div>
          ))}
          {me.role === "OWNER" && side === "ALL" && (
            <details className="mt-2 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-bold text-teal-d">{t("Set monthly limits")}</summary>
              <form action={saveBudgets} className="mt-3 grid gap-2">
                {EXPENSE_CATEGORIES.map((c) => (
                  <label key={c} className="flex items-center justify-between gap-3 text-sm capitalize">{t(c)}
                    <input name={`limit_${c}`} type="number" min="0" step="10" className="input w-32 py-1.5" defaultValue={budgets.get(c) ?? ""} placeholder={t("No limit")} dir="ltr" />
                  </label>
                ))}
                <p className="text-xs text-ink-2">{t("In dollars, per month. You get a notification at 80% and when a limit is passed.")}</p>
                <Submit className="btn-o btn-sm justify-self-start">{t("Save limits")}</Submit>
              </form>
            </details>
          )}
        </div>
      </div>

      <div className="card mt-5 overflow-x-auto" id="forecast">
        <div className="card-title">{t("Next 3 months (estimate)")} {ahead.some((r) => r.profit < 0) ? <span className="pill-r">{t("A short month is coming")}</span> : <span className="pill-g">{t("Looks fine")}</span>}</div>
        <table className="tbl">
          <thead><tr><th>{t("Month")}</th><th className="text-end">{t("Monthly packages")}</th><th className="text-end">{t("Invoices to collect")}</th><th className="text-end">{t("Salaries")}</th><th className="text-end">{t("Usual other costs")}</th><th className="text-end">{t("Profit")}</th></tr></thead>
          <tbody>
            {ahead.map((r) => (
              <tr key={r.key}>
                <td className="font-semibold">{A.month(r.start)}</td>
                <td className="num text-end">{m(r.packages)}</td>
                <td className="num text-end">{m(r.invoices)}</td>
                <td className="num text-end">{m(r.salaries)}</td>
                <td className="num text-end">{m(r.other)}</td>
                <td className={`num text-end font-extrabold ${r.profit < 0 ? "text-bad" : "text-good"}`}><span dir="ltr">{m(r.profit)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-ink-2">{t("Counts running packages, unpaid invoices (late ones in the first month), salaries, and your average other costs of the last 3 months. New projects are not in it yet.")}</p>
      </div>

      {owner && side === "ALL" && (
        <div className="card mt-5" id="owner-pay">
          <div className="card-title">{t("My pay as owner, this year")}
            {pay.level === "over" ? <span className="pill-r">{t("You took more than the profit")}</span> : pay.level === "tight" ? <span className="pill-y">{t("Keep it in the business for now")}</span> : <span className="pill-g">{t("Safe to take {a}", { a: m(pay.safe) })}</span>}
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Kpi label={t("Profit this year")} value={m(pay.profit)} />
            <Kpi label={t("You took")} value={m(pay.drawn)} />
            <Kpi label={t("Left in the business")} value={m(pay.kept)} />
            <Kpi label={t("Safe to take now")} value={m(pay.safe)} />
          </div>
          <p className="mt-2 text-xs text-ink-2">{t("Safe to take keeps one month of costs ({a}) in the bank. Money you take is not a cost, so profit does not change.", { a: m(pay.cushion) })}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <form action={addOwnerDraw} className="flex flex-wrap items-center gap-2 self-start">
              <input name="amountUsd" type="number" min="1" required className="input w-32" placeholder="$" aria-label={t("Amount ($)")} dir="ltr" />
              <input name="note" maxLength={120} className="input flex-1" placeholder={t("Note (optional)")} aria-label={t("Note (optional)")} />
              <Submit className="btn-o btn-sm">{t("I took this out")}</Submit>
            </form>
            {draws.length > 0 && (
              <ul className="divide-y divide-line text-sm">
                {draws.slice(0, 5).map((d) => (
                  <li key={d.id} className="flex items-center gap-2 py-1.5" data-draw={d.amountUsd}>
                    <span className="text-ink-2">{day(d.date)}</span><span className="flex-1">{d.note}</span><b className="num">{m(d.amountUsd)}</b>
                    <form action={deleteOwnerDraw}><input type="hidden" name="id" value={d.id} /><button data-confirm="" className="text-xs text-ink-2 hover:text-bad" aria-label={t("Remove {name}", { name: m(d.amountUsd) })}>✕</button></form>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="card mt-5" id="recurring">
        <div className="card-title">{t("Monthly bills")} <span className="pill-k num">{t("{a} a month", { a: m(monthlyTotal(bills)) })}</span></div>
        {bills.length === 0 ? <p className="text-sm text-ink-2">{t("No monthly bills yet. Add rent, internet or software here and they are recorded on their day.")}</p> : (
          <ul className="divide-y divide-line">
            {bills.map((b) => (
              <li key={b.id} className={`flex flex-wrap items-center gap-2 py-2 text-sm ${b.active ? "" : "opacity-60"}`} data-bill={b.label}>
                <span className="font-semibold">{b.label}</span>
                <span className="pill-k capitalize">{t(b.category)}</span>
                <span className="text-xs text-ink-2">{t("Every month on day {d}", { d: b.day })}</span>
                {b.lastPeriod === thisPeriod && <span className="pill-g">{t("Added this month")}</span>}
                {!b.active && <span className="pill-k">{t("Paused")}</span>}
                <span className="num ms-auto font-extrabold">{m(b.amountUsd)}</span>
                {me.role === "OWNER" && (
                  <span className="flex gap-1">
                    <form action={toggleRecurring}><input type="hidden" name="id" value={b.id} /><button className="btn-ghost btn-sm">{b.active ? t("Pause") : t("Start again")}</button></form>
                    <form action={deleteRecurring}><input type="hidden" name="id" value={b.id} /><button data-confirm="" className="btn-ghost btn-sm text-bad" aria-label={t("Remove {name}", { name: b.label })}>✕</button></form>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {me.role === "OWNER" && (
          <details className="mt-3 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-bold text-teal-d">{t("Add a monthly bill")}</summary>
            <form action={saveRecurring} className="mt-3 grid gap-2 sm:grid-cols-5">
              <input name="label" required minLength={2} maxLength={80} className="input sm:col-span-2" placeholder={t("What is it? (e.g. Office internet)")} aria-label={t("What is it?")} />
              <select name="category" className="input capitalize" aria-label={t("Type")} defaultValue="rent">
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}
              </select>
              <input name="amountUsd" type="number" min="1" required className="input" placeholder="$" aria-label={t("Amount ($)")} dir="ltr" />
              <input name="day" type="number" min="1" max="28" required defaultValue={1} className="input" aria-label={t("Day of the month")} dir="ltr" />
              <select name="side" className="input" aria-label={t("Side")} defaultValue="BOTH">
                {(["BOTH", "PRODUCTION", "DEV"] as const).map((v) => <option key={v} value={v}>{t(SIDE_LABEL[v])}</option>)}
              </select>
              <Submit className="btn-o btn-sm justify-self-start">{t("Add bill")}</Submit>
            </form>
          </details>
        )}
      </div>

      <div className="card mt-5 overflow-x-auto">
        <div className="card-title">{t("Profit per project")} {profits.some((p) => p.overBudget) && <span className="pill-r">{t("{n} over budget", { n: profits.filter((p) => p.overBudget).length })}</span>}</div>
        <table className="tbl">
          <thead><tr><th>{t("Project")}</th><th>{t("Client")}</th><th>{t("Side")}</th><th>{t("Hours")}</th><th className="text-end">{t("Price")}</th><th className="text-end">{t("Cost (hours + extras)")}</th><th className="text-end">{t("Profit")}</th></tr></thead>
          <tbody>
            {profits.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/admin/projects/${p.id}`} className="font-semibold hover:text-orange">{p.title}</Link></td>
                <td>{p.client}</td>
                <td><span className={p.side === "DEV" ? "pill-o" : "pill-t"}>{t(SIDE_LABEL[p.side])}</span></td>
                <td className={p.budgetHours && p.hoursUsed > p.budgetHours ? "font-bold text-bad" : ""}>{p.budgetHours ? t("{a} of {b} h", { a: p.hoursUsed.toFixed(1), b: p.budgetHours }) : hours(p.hoursUsed * 60)}</td>
                <td className="num text-end">{m(p.price)}</td>
                <td className="num text-end">{m(p.cost)}</td>
                <td className={`num text-end font-extrabold ${p.price === 0 ? "text-ink-2" : p.profit < 0 ? "text-bad" : "text-good"}`}>{p.price === 0 ? <span className="text-xs font-semibold">{t("In monthly package")}</span> : <><span dir="ltr">{m(p.profit)}</span>{p.margin != null && <span className="ms-1.5 text-xs font-semibold text-ink-2">({p.margin}%)</span>}</>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="card overflow-x-auto">
          <div className="card-title">{t("Invoices")} <span className="text-xs font-semibold text-ink-2">{t("To collect:")} <b className="num text-ink">{m(toCollect)}</b></span></div>
          <table className="tbl" id="invoices">
            <thead><tr><th>{t("Number")}</th><th>{t("Client")}</th><th>{t("Due")}</th><th className="text-end">{t("Total")}</th><th className="text-end">{t("Balance due")}</th><th>{t("Status")}</th><th></th></tr></thead>
            <tbody>
              {invoices.map((i) => {
                const b = bal.get(i.id)!;
                const late = b.due > 0 && i.dueAt < new Date();
                const fee = late ? lateFee(b.due, i.dueAt, new Date(), set.lateFeePct).fee : 0;
                const pill = b.state === "paid" ? ["pill-g", t("Paid")] : late ? ["pill-r", b.state === "partial" ? t("Partly paid, late") : t("Late")] : b.state === "partial" ? ["pill-y", t("Partly paid")] : [PILL[i.status], t(INVOICE_STATUS_LABEL[i.status])];
                return (
                  <tr key={i.id} data-invoice={i.number}>
                    <td className="font-semibold"><a href={`/invoice/${i.id}`} target="_blank" className="hover:text-orange-d hover:underline">{i.number}</a></td>
                    <td>{i.client.company}{i.method && b.due > 0 && <span className="block text-xs text-orange-d">{t("Client says paid by {m}", { m: t(i.method) })}</span>}</td>
                    <td>{day(i.dueAt)}</td>
                    <td className="num text-end">{m(i.totalUsd)}{(b.net > 0 && b.due > 0) && <span className="block text-xs text-ink-2">{t("paid {a}", { a: m(b.net) })}</span>}</td>
                    <td className={`num text-end font-bold ${b.due ? (late ? "text-bad" : "") : "text-ink-2"}`}>{m(b.due)}{fee > 0 && <span className="block text-xs font-semibold text-bad">{t("+ late fee {a}", { a: m(fee) })}</span>}</td>
                    <td><span className={pill[0]}>{pill[1]}</span></td>
                    <td>
                      {b.due > 0 && (
                        <form action={setInvoiceStatus} className="flex gap-1">
                          <input type="hidden" name="id" value={i.id} /><input type="hidden" name="status" value="PAID" />
                          <select name="method" defaultValue={i.method ?? "Cash"} className="input w-auto px-2 py-1 text-xs" aria-label={t("Payment method")}>{PAYMENT_METHODS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
                          <Submit className="btn-t btn-sm">{t("Paid")}</Submit>
                        </form>
                      )}
                      <details className="inv-more mt-1">
                        <summary className="cursor-pointer text-xs font-bold text-teal-d">{t("Part payment, refund…")}</summary>
                        <form action={recordPayment} className="mt-2 grid gap-1.5 rounded-xl bg-panel p-2 text-xs">
                          <input type="hidden" name="id" value={i.id} />
                          <select name="kind" className="input px-2 py-1 text-xs" aria-label={t("What happened")}>
                            {b.due > 0 && <option value="PAYMENT">{t("Payment received (all or part)")}</option>}
                            {me.role === "OWNER" && b.net > 0 && <option value="REFUND">{t("Refund to the client")}</option>}
                            {me.role === "OWNER" && b.due > 0 && <option value="CREDIT">{t("Credit note (take off what they owe)")}</option>}
                          </select>
                          <div className="flex gap-1">
                            <input name="amount" type="number" min="1" required defaultValue={b.due || undefined} className="input min-w-0 px-2 py-1 text-xs" aria-label={t("Amount")} dir="ltr" />
                            <select name="cur" className="input w-16 px-1 py-1 text-xs" aria-label={t("Currency")}><option>USD</option><option>IQD</option></select>
                          </div>
                          <select name="method" className="input px-2 py-1 text-xs" aria-label={t("Payment method")} defaultValue={i.method ?? "Cash"}>{PAYMENT_METHODS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
                          <input name="date" type="date" className="input px-2 py-1 text-xs" aria-label={t("Date")} />
                          <input name="note" maxLength={200} className="input px-2 py-1 text-xs" placeholder={t("Note (optional)")} aria-label={t("Note (optional)")} />
                          <Submit className="btn-k btn-sm justify-self-start">{t("Save")}</Submit>
                        </form>
                        {b.net === 0 && b.due > 0 && (
                          <form action={setInvoiceStatus} className="mt-1.5">
                            <input type="hidden" name="id" value={i.id} /><input type="hidden" name="status" value="CANCELLED" />
                            <button data-confirm="" className="text-xs font-bold text-bad hover:underline">{t("Cancel this invoice")}</button>
                          </form>
                        )}
                      </details>
                      {b.due > 0 && i.client.phone && (
                        <a className="text-xs font-bold text-good" target="_blank" href={`https://wa.me/${i.client.phone.replace(/\D/g, "")}?text=${encodeURIComponent(t("Hello {name}, a friendly reminder from Shoshi: invoice {no} for ${amount} was due on {d}. Thank you!", { name: i.client.contact, no: i.number, amount: b.due, d: day(i.dueAt) }))}`}>{t("WhatsApp reminder")}</a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid content-start gap-5">
          <div className="card">
            <div className="card-title">{t("This month")} <span className="text-xs font-semibold text-ink-2">{A.month(new Date())}</span></div>
            <form action={billPackages} className="border-b border-line pb-3">
              <div className="flex justify-between text-sm"><b>{t("Monthly packages")}</b><span className="num">{t("{a} of {b} billed", { a: subs.length - toBill.length, b: subs.length })}</span></div>
              {toBill.length > 0 ? (
                <>
                  <p className="mt-1 text-xs text-ink-2">{toBill.map((x) => `${x.client.company} (${usd(x.priceUsd)})`).join(", ")}</p>
                  <div className="mt-2"><Submit className="btn-o btn-sm">{t("Send {n} package invoices", { n: toBill.length })}</Submit></div>
                </>
              ) : <p className="mt-1 text-xs font-semibold text-good">{t("Every package is billed for this month.")}</p>}
            </form>
            {me.role === "OWNER" && (
              <form action={recordSalaries} className="pt-3">
                <div className="flex justify-between text-sm"><b>{t("Salaries")}</b><span className="num">{t("{a} of {b} recorded", { a: payroll.length - unpaidStaff.length, b: payroll.length })}</span></div>
                {unpaidStaff.length > 0 ? (
                  <>
                    <p className="mt-1 text-xs text-ink-2">{unpaidStaff.map((u) => `${u.name} ${usd(u.monthlySalary)}`).join(", ")}</p>
                    <div className="mt-2"><Submit className="btn-k btn-sm">{t("Record salaries ({v})", { v: usd(unpaidStaff.reduce((a, u) => a + u.monthlySalary, 0)) })}</Submit></div>
                  </>
                ) : <p className="mt-1 text-xs font-semibold text-good">{t("All salaries are recorded for this month.")}</p>}
              </form>
            )}
          </div>
          <form action={createInvoice} className="card" id="new-invoice">
            <div className="card-title">{t("New invoice")}</div>
            <select name="clientId" className="input" required aria-label={t("Client")}><option value="">{t("Choose client")}</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}</select>
            <select name="projectId" className="input mt-2" aria-label={t("Project")}><option value="">{t("No project")}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.code} {p.title}</option>)}</select>
            <label className="label" htmlFor="items">{t("Lines (one per line, price at the end)")}</label>
            <textarea id="items" name="items" className="input min-h-20" placeholder={t("Brand Boost, December 1200\n3 x Extra photo 40")} required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-ink-2">{t("Discount ($)")}<input name="discountUsd" type="number" min="0" className="input mt-1" placeholder="0" dir="ltr" /></label>
              <label className="text-xs font-semibold text-ink-2">{t("Tax (%)")}<input name="taxPct" type="number" min="0" max="100" step="0.5" className="input mt-1" placeholder={String(set.taxPct)} dir="ltr" /></label>
              <label className="text-xs font-semibold text-ink-2">{t("Payment terms")}
                <select name="termsDays" className="input mt-1" defaultValue={String(set.termsDays)}>{[...new Set([...TERMS, set.termsDays])].sort((x, y) => x - y).map((d) => <option key={d} value={d}>{d === 0 ? t("Due on receipt") : t("{n} days", { n: d })}</option>)}</select>
              </label>
              <label className="text-xs font-semibold text-ink-2">{t("Due date")}<input id="dueAt" name="dueAt" type="date" className="input mt-1" /></label>
            </div>
            <textarea name="note" maxLength={300} className="input mt-2 min-h-12 text-sm" placeholder={set.bankNote || t("Note on the invoice (optional)")} aria-label={t("Note on the invoice (optional)")} />
            <div className="mt-3"><Submit>{t("Create and send")}</Submit></div>
          </form>
          <form action={addTransaction} className="card scroll-mt-24 target:ring-2 target:ring-orange" id="add-money">
            <div className="card-title">{t("Add income or expense")}</div>
            <div className="grid grid-cols-2 gap-2">
              <select name="type" className="input" aria-label={t("Type")}><option value="EXPENSE">{t("Expense")}</option><option value="INCOME">{t("Income")}</option></select>
              <select name="side" className="input" aria-label={t("Side")}><option value="BOTH">{t("Shared")}</option><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option></select>
              <select name="category" className="input" aria-label={t("Category")}>
                <optgroup label={t("Expense")}>{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}</optgroup>
                <optgroup label={t("Income")}>{INCOME_CATEGORIES.map((c) => <option key={"i" + c} value={c}>{t(c)}</option>)}</optgroup>
              </select>
              <div className="flex gap-1">
                <input name="amountUsd" type="number" min="1" className="input min-w-0" placeholder={t("Amount")} aria-label={t("Amount")} required />
                <select name="currency" className="input w-20 px-2" aria-label={t("Currency")}><option value="USD">USD</option><option value="IQD">IQD</option></select>
              </div>
            </div>
            <input name="note" className="input mt-2" placeholder={t("Note (optional)")} aria-label={t("Note")} />
            <input name="date" type="date" className="input mt-2" aria-label={t("Date")} />
            <label className="label" htmlFor="receipt">{t("Receipt photo (optional)")}</label>
            <input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" capture="environment" className="input py-1.5 text-xs" />
            <div className="mt-3"><Submit>{t("Add")}</Submit></div>
          </form>
        </div>
      </div>

      <div className="card mt-5 overflow-x-auto">
        <div className="card-title">{t("Latest money movements")}</div>
        <table className="tbl">
          <tbody>
            {recent.map((x) => (
              <tr key={x.id}>
                <td>{day(x.date)}</td>
                <td><span className={x.type === "INCOME" ? "pill-g" : "pill-r"}>{x.type === "INCOME" ? t("In") : t("Out")}</span></td>
                <td className="capitalize">{t(x.category)}</td>
                <td className="text-ink-2">{x.note ?? x.project?.title ?? ""}{x.receipt && <a className="ms-2 text-xs font-bold text-teal-d" href={`/files/${x.receipt.id}`} target="_blank">🧾 {t("Receipt")}</a>}</td>
                <td>{t(SIDE_LABEL[x.side])}</td>
                <td className={`num text-end font-bold ${x.type === "INCOME" ? "text-good" : "text-bad"}`}>{x.type === "INCOME" ? "+" : "−"}{m(x.amountUsd)}</td>
                <td>{me.role === "OWNER" && !x.invoiceId && <form action={deleteTransaction}><input type="hidden" name="id" value={x.id} /><button data-confirm="" className="text-xs text-ink-2 hover:text-bad">{t("Delete")}</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
