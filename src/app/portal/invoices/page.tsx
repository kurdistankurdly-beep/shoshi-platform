import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { claimPayment } from "@/app/actions/portal";
import { INVOICE_STATUS_LABEL, PAYMENT_METHODS } from "@/lib/constants";
import { dayFull, usd, iqd } from "@/lib/format";

const PILL: Record<string, string> = { PAID: "pill-g", OVERDUE: "pill-r", SENT: "pill-y", DRAFT: "pill-k", CANCELLED: "pill-k" };

export default async function Invoices() {
  const user = await requireClient();
  const invoices = await db.invoice.findMany({ where: { clientId: user.client.id, status: { not: "DRAFT" } }, include: { project: true }, orderBy: { issuedAt: "desc" } });
  return (
    <>
      <PageHead title="Invoices" sub="Pay by FIB, Qi Card, ZainCash, bank transfer or cash." />
      {invoices.length === 0 ? <Empty>No invoices yet.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Invoice</th><th>For</th><th>Due</th><th className="text-end">Amount</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {invoices.map((i) => {
                const items = i.items as { text: string }[];
                return (
                  <tr key={i.id}>
                    <td className="font-bold"><a href={`/invoice/${i.id}`} target="_blank" className="hover:text-orange-d hover:underline">{i.number}</a><span className="block text-xs font-semibold text-teal-d">Print / PDF</span></td>
                    <td>{items.map((x) => x.text).join(", ")}</td>
                    <td>{dayFull(i.dueAt)}</td>
                    <td className="num text-end"><b>{usd(i.totalUsd)}</b><br /><span className="text-xs text-ink-2">{iqd(i.totalUsd)}</span></td>
                    <td><span className={PILL[i.status]}>{INVOICE_STATUS_LABEL[i.status]}</span></td>
                    <td>
                      {i.status === "PAID" ? <span className="text-xs text-ink-2">Paid {dayFull(i.paidAt)} · {i.method}</span> : i.method ? (
                        <span className="text-xs text-ink-2">You paid by {i.method}. We are confirming.</span>
                      ) : (
                        <form action={claimPayment} className="flex gap-2">
                          <input type="hidden" name="invoiceId" value={i.id} />
                          <select name="method" className="input w-auto py-1.5" aria-label="Payment method">{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>
                          <Submit>I paid</Submit>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-ink-2">Online card payment (FIB / Qi Card gateway) will be switched on when Shoshi opens a merchant account.</p>
        </div>
      )}
    </>
  );
}
