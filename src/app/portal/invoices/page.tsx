import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { claimPayment } from "@/app/actions/portal";
import { PAYMENT_METHODS } from "@/lib/constants";
import { usd, iqd } from "@/lib/format";
import { invoiceBalance } from "@/lib/invoice-math";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";

const PILL: Record<string, string> = { PAID: "pill-g", OVERDUE: "pill-r", SENT: "pill-y", DRAFT: "pill-k", CANCELLED: "pill-k" };

export default async function Invoices() {
  const user = await requireClient();
  const { p: t, locale } = await getPortalDict();
  const x = t.invoices;
  const full = (d: Date | null) => dateIn(locale, d, { day: "numeric", month: "short", year: "numeric" });
  const invoices = await db.invoice.findMany({ where: { clientId: user.client.id, status: { not: "DRAFT" } }, include: { project: true, payments: true }, orderBy: { issuedAt: "desc" } });
  const owed = invoices.reduce((a, i) => a + invoiceBalance(i, i.payments).due, 0);
  return (
    <>
      <PageHead title={x.title} sub={x.sub}>
        {owed > 0 && <span className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">{x.toPay}: <span className="num text-yellow">{usd(owed)}</span></span>}
      </PageHead>
      {invoices.length === 0 ? <Empty>{x.empty}</Empty> : (
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>{x.invoice}</th><th>{x.for}</th><th>{x.due}</th><th className="text-end">{x.amount}</th><th>{x.status}</th><th></th></tr></thead>
            <tbody>
              {invoices.map((i) => {
                const items = i.items as { text: string }[];
                const b = invoiceBalance(i, i.payments);
                return (
                  <tr key={i.id}>
                    <td className="font-bold"><a href={`/invoice/${i.id}`} target="_blank" className="hover:text-orange-d hover:underline">{i.number}</a><span className="block text-xs font-semibold text-teal-d">{x.print}</span></td>
                    <td>{items.map((x) => x.text).join(", ")}</td>
                    <td>{full(i.dueAt)}</td>
                    <td className="num text-end"><b>{usd(i.totalUsd)}</b><br /><span className="text-xs text-ink-2">{iqd(i.totalUsd, i.rateIqd ?? undefined)}</span>
                      {b.state === "partial" && <span className="block text-xs"><span className="text-ink-2">{x.paidSoFar} {usd(b.net)}</span><br /><b className="text-bad">{x.balance} {usd(b.due)}</b></span>}
                    </td>
                    <td><span className={b.state === "partial" ? "pill-y" : PILL[i.status]}>{b.state === "partial" ? x.partly : x.st[i.status]}</span></td>
                    <td>
                      {i.status === "PAID" ? <span className="text-xs text-ink-2">{x.paid} {full(i.paidAt)} · {i.method}</span> : i.method ? (
                        <span className="text-xs text-ink-2">{x.youPaid(i.method)}</span>
                      ) : (
                        <form action={claimPayment} className="flex gap-2">
                          <input type="hidden" name="invoiceId" value={i.id} />
                          <select name="method" className="input w-auto py-1.5" aria-label={x.method}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>
                          <Submit>{x.iPaid}</Submit>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-ink-2">{x.gateway}</p>
        </div>
      )}
    </>
  );
}
