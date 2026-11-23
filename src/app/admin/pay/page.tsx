import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { getAdminT } from "@/lib/admin-i18n";
import { iqd, usd } from "@/lib/format";

export const metadata = { title: "My pay" };

/** Each team member's own salary payments and hours, with a payslip per month. Nobody else's. */
export default async function MyPay() {
  const me = await requireStaff();
  const L = await getAdminT();
  const { t, hours } = L;
  const since = new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1);
  const [paid, logs] = await Promise.all([
    db.transaction.findMany({ where: { userId: me.id, category: "salaries", type: "EXPENSE" }, orderBy: { date: "desc" }, take: 12 }),
    db.timeLog.findMany({ where: { userId: me.id, date: { gte: since } }, select: { minutes: true, date: true } }),
  ]);
  const minutesIn = (period: string) => logs.filter((l) => `${l.date.getFullYear()}-${String(l.date.getMonth() + 1).padStart(2, "0")}` === period).reduce((a, l) => a + l.minutes, 0);
  const monthOf = (period: string) => { const [y, m] = period.split("-").map(Number); return L.month(new Date(y, m - 1, 1)); };
  return (
    <>
      <PageHead title={t("My pay")} sub={me.monthlySalary ? t("Monthly salary: {a}", { a: usd(me.monthlySalary) }) : undefined} />
      {!paid.length ? <Empty>{t("No salary payments yet.")}</Empty> : (
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>{t("Month")}</th><th className="text-end">{t("Paid")}</th><th>{t("Date")}</th><th>{t("Hours logged")}</th><th></th></tr></thead>
            <tbody>
              {paid.map((x) => {
                const period = x.period ?? `${x.date.getFullYear()}-${String(x.date.getMonth() + 1).padStart(2, "0")}`;
                return (
                  <tr key={x.id}>
                    <td className="font-semibold">{monthOf(period)}</td>
                    <td className="num text-end"><b>{usd(x.amountUsd)}</b><span className="block text-xs text-ink-2">{iqd(x.amountUsd)}</span></td>
                    <td>{L.day(x.date)}</td>
                    <td>{hours(minutesIn(period))}</td>
                    <td><a className="font-bold text-teal-d hover:underline" href={`/payslip/${x.id}`} target="_blank">{t("Payslip")}</a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
