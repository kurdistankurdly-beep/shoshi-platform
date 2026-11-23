import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { iqd, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { ROLE_LABEL } from "@/lib/constants";
import { CONTACT } from "@/lib/contact";
import { PrintButton } from "@/app/invoice/[id]/PrintButton";

export const metadata = { title: "Payslip", robots: { index: false } };

/* Printable payslip (A5-ish). The team member themself or the owner can open it. */
export default async function Payslip({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await currentUser();
  if (!viewer) redirect("/login");
  const { id } = await params;
  const x = await db.transaction.findUnique({ where: { id }, include: { user: true } });
  if (!x || x.category !== "salaries" || !x.user) notFound();
  if (viewer.id !== x.userId && viewer.role !== "OWNER") notFound();
  const { t, dayFull, dir, hours, month } = await getAdminT();
  const period = x.period ?? `${x.date.getFullYear()}-${String(x.date.getMonth() + 1).padStart(2, "0")}`;
  const [y, m] = period.split("-").map(Number);
  const from = new Date(y, m - 1, 1), to = new Date(y, m, 1);
  const minutes = (await db.timeLog.aggregate({ where: { userId: x.userId!, date: { gte: from, lt: to } }, _sum: { minutes: true } }))._sum.minutes ?? 0;
  const back = viewer.role === "OWNER" && viewer.id !== x.userId ? "/admin/team" : "/admin/pay";
  return (
    <div dir={dir} className="min-h-screen bg-panel py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[160mm] justify-between px-4 print:hidden">
        <a href={back} className="btn-ghost btn-sm">{dir === "rtl" ? "→" : "←"} {t("Back")}</a>
        <PrintButton label={t("Print or save PDF")} />
      </div>
      <article className="relative mx-auto max-w-[160mm] overflow-hidden bg-white p-[12mm] shadow-xl print:shadow-none">
        <i className="absolute inset-y-0 start-0 w-2 bg-teal" /><i className="absolute inset-y-0 end-0 w-2 bg-orange" />
        <header className="flex items-start justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-color.png" alt="Shoshi" className="h-12" />
          <div className="text-end">
            <h1 className="text-3xl font-black tracking-tight">{t("PAYSLIP")}</h1>
            <div className="text-lg font-bold text-orange">{month(from)}</div>
          </div>
        </header>
        <section className="mt-8 grid grid-cols-2 gap-6 text-sm">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("Employee")}</div>
            <b className="text-base">{x.user.name}</b>
            <p>{x.user.jobTitle ?? t(ROLE_LABEL[x.user.role])}</p>
          </div>
          <div className="text-end">
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("From")}</div>
            <b>{t("Shoshi Production and Dev")}</b>
            <p>{t("Erbil, Kurdistan Region, Iraq")}</p>
            <p dir="ltr" className="text-end">{CONTACT.phone}</p>
          </div>
        </section>
        <table className="mt-8 w-full text-sm">
          <tbody>
            <tr className="border-b border-line"><td className="py-3">{t("Monthly salary")}</td><td className="num py-3 text-end font-semibold">{usd(x.amountUsd)}</td></tr>
            <tr className="border-b border-line"><td className="py-3">{t("Hours logged")}</td><td className="num py-3 text-end">{hours(minutes)}</td></tr>
            <tr className="border-b border-line"><td className="py-3">{t("Paid on")}</td><td className="py-3 text-end">{dayFull(x.date)}</td></tr>
          </tbody>
        </table>
        <div className="mt-6 flex justify-end">
          <div className="w-60 rounded-2xl bg-ink p-5 text-white">
            <div className="text-sm text-[#cfd6da]">{t("Paid")}</div>
            <div className="num text-3xl font-black text-yellow">{usd(x.amountUsd)}</div>
            <div className="num text-sm text-[#cfd6da]">≈ {iqd(x.amountUsd)}</div>
          </div>
        </div>
        <p className="mt-8 text-xs text-ink-2">{t("Thank you for your work this month.")}</p>
      </article>
    </div>
  );
}
