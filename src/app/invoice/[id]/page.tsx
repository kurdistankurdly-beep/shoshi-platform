import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { iqd, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { INVOICE_STATUS_LABEL } from "@/lib/constants";
import { invoiceBalance, invoiceTotals, lateFee } from "@/lib/invoice-math";
import { moneySettings } from "@/lib/money-settings";
import { PrintButton } from "./PrintButton";
import { CONTACT } from "@/lib/contact";

export const metadata = { title: "Invoice", robots: { index: false } };

/* Printable invoice (A4). Staff and the invoice's own client can open it; "Save as PDF" from the print dialog. */
export default async function InvoicePrint({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const { t, dayFull, dir } = await getAdminT();
  const inv = await db.invoice.findUnique({ where: { id }, include: { client: true, project: true, payments: { orderBy: { date: "asc" } } } });
  if (!inv) notFound();
  if (user.role === "CLIENT" && user.client?.id !== inv.clientId) notFound();
  const items = inv.items as { text: string; qty: number; priceUsd: number }[];
  const back = user.role === "CLIENT" ? "/portal/invoices" : "/admin/finance";
  const tot = invoiceTotals(items, inv.discountUsd, inv.taxPct);
  // Older invoices may have a total that was set by hand; the lines then only explain it.
  const exact = tot.total === inv.totalUsd;
  const b = invoiceBalance(inv, inv.payments);
  const set = await moneySettings();
  const late = b.due > 0 && inv.dueAt < new Date() ? lateFee(b.due, inv.dueAt, new Date(), set.lateFeePct) : null;
  const rate = inv.rateIqd ?? undefined;
  const KIND: Record<string, string> = { PAYMENT: t("Payment"), REFUND: t("Refund"), CREDIT: t("Credit note") };
  return (
    <div dir={dir} className="min-h-screen bg-panel py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] justify-between px-4 print:hidden">
        <a href={back} className="btn-ghost btn-sm">{dir === "rtl" ? "→" : "←"} {t("Back")}</a>
        <PrintButton label={t("Print or save PDF")} />
      </div>
      <article className="relative mx-auto min-h-[297mm] max-w-[210mm] overflow-hidden bg-white p-[16mm] shadow-xl print:shadow-none">
        <i className="absolute inset-y-0 start-0 w-2 bg-teal" /><i className="absolute inset-y-0 end-0 w-2 bg-orange" />
        <header className="flex items-start justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-color.png" alt="Shoshi" className="h-16" />
          <div className="text-end">
            <h1 className="text-4xl font-black tracking-tight">{t("INVOICE")}</h1>
            <div className="num text-lg font-bold text-orange">{inv.number}</div>
            <span className={`mt-1 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${inv.status === "PAID" ? "bg-good-l text-good" : "bg-yellow-l text-[#8a6a0a]"}`}>{t(INVOICE_STATUS_LABEL[inv.status])}</span>
          </div>
        </header>

        <section className="mt-10 grid grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("From")}</div>
            <b>{t("Shoshi Production and Dev")}</b>
            <p>{t("Erbil, Kurdistan Region, Iraq")}</p>
            <p dir="ltr" className="text-start">{CONTACT.phone} · {CONTACT.email}</p>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("Bill to")}</div>
            <b>{inv.client.company}</b>
            <p>{inv.client.contact}</p>
            {inv.client.phone && <p dir="ltr">{inv.client.phone}</p>}
            {inv.client.city && <p>{inv.client.city}</p>}
          </div>
          <div className="text-end">
            <div><span className="text-ink-2">{t("Issued")} </span><b>{dayFull(inv.issuedAt)}</b></div>
            <div><span className="text-ink-2">{t("Due")} </span><b>{dayFull(inv.dueAt)}</b></div>
            {inv.termsDays != null && <div><span className="text-ink-2">{t("Terms")} </span><b>{inv.termsDays === 0 ? t("Due on receipt") : t("{n} days", { n: inv.termsDays })}</b></div>}
            {inv.project && <div><span className="text-ink-2">{t("Project")} </span><b>{inv.project.code}</b></div>}
          </div>
        </section>

        <table className="mt-10 w-full text-sm">
          <thead>
            <tr className="border-b-2 border-ink text-start text-xs uppercase tracking-wide text-ink-2">
              <th className="py-2 text-start">{t("Description")}</th><th className="w-16 py-2 text-end">{t("Qty")}</th><th className="w-28 py-2 text-end">{t("Price")}</th><th className="w-28 py-2 text-end">{t("Total")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((l, i) => (
              <tr key={i} className="border-b border-line">
                <td className="py-3">{l.text}</td>
                <td className="num py-3 text-end">{l.qty}</td>
                <td className="num py-3 text-end">{usd(l.priceUsd)}</td>
                <td className="num py-3 text-end font-semibold">{usd(l.priceUsd * l.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-72">
            {exact && (tot.discount > 0 || tot.tax > 0) && (
              <dl className="mb-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                <dt className="text-ink-2">{t("Subtotal")}</dt><dd className="num text-end">{usd(tot.subtotal)}</dd>
                {tot.discount > 0 && <><dt className="text-ink-2">{t("Discount")}</dt><dd className="num text-end">−{usd(tot.discount)}</dd></>}
                {inv.taxPct > 0 && <><dt className="text-ink-2">{t("Tax {p}%", { p: inv.taxPct })}</dt><dd className="num text-end">{usd(tot.tax)}</dd></>}
              </dl>
            )}
            <div className="rounded-2xl bg-ink p-5 text-white">
              <div className="flex justify-between text-sm text-[#cfd6da]"><span>{t("Total")}</span><span>USD</span></div>
              <div className="num text-3xl font-black text-yellow">{usd(inv.totalUsd)}</div>
              <div className="num text-sm text-[#cfd6da]">≈ {iqd(inv.totalUsd, rate)}{rate ? ` · ${t("rate {r}", { r: rate.toLocaleString("en-US") })}` : ""}</div>
            </div>
            {inv.payments.length > 0 && (
              <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm" id="payments">
                {inv.payments.map((p) => (
                  <div key={p.id} className="contents">
                    <dt className="text-ink-2">{KIND[p.kind]} <span className="num">{p.number}</span> · {dayFull(p.date)}{p.method ? ` · ${t(p.method)}` : ""}</dt>
                    <dd className="num text-end">{p.kind === "REFUND" ? "+" : "−"}{usd(p.amountUsd)}</dd>
                  </div>
                ))}
                <dt className="border-t-2 border-ink pt-1 font-bold">{t("Balance due")}</dt><dd className="num border-t-2 border-ink pt-1 text-end font-black">{usd(b.due)}</dd>
              </dl>
            )}
          </div>
        </div>

        <section className="mt-10 grid grid-cols-2 gap-6 text-sm">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("How to pay")}</div>
            <p>{t("FIB, Qi Card, ZainCash, bank transfer or cash at our office.")}</p>
            <p>{t("Please write {no} in the payment note.", { no: inv.number })}</p>
            {inv.note && <p className="mt-2 whitespace-pre-line">{inv.note}</p>}
            {set.lateFeePct > 0 && <p className="mt-2 text-ink-2">{t("Late payments add {p}% of the unpaid amount for each month late.", { p: set.lateFeePct })}</p>}
            {late && late.fee > 0 && <p className="mt-1 font-bold text-bad">{t("Late fee so far: {a}", { a: usd(late.fee) })}</p>}
          </div>
          {b.state === "paid" && (
            <div className="text-end">
              <div className="inline-block -rotate-6 rounded-xl border-4 border-good px-4 py-2 text-2xl font-black text-good">{t("PAID")}</div>
              <p className="mt-2 text-ink-2">{dayFull(inv.paidAt)}{inv.method ? ` · ${t(inv.method)}` : ""}</p>
            </div>
          )}
        </section>

        <footer className="absolute inset-x-[16mm] bottom-[12mm] border-t border-line pt-3 text-center text-xs text-ink-2">
          {t("Thank you for working with Shoshi. Get People Talking About your Brand.")}
        </footer>
      </article>
    </div>
  );
}
