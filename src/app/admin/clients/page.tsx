import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AddPanel } from "@/components/app/AddPanel";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { createClient } from "@/app/actions/admin";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { clientsHealth } from "@/lib/health-data";
import { HEALTH_PILL } from "@/lib/health";

export const metadata = { title: "Clients" };

export default async function Clients() {
  await requireAdmin();
  const { t } = await getAdminT();
  const clients = await db.client.findMany({
    include: { projects: true, invoices: true, subscriptions: { where: { active: true }, include: { package: true } }, user: true },
    orderBy: { company: "asc" },
  });
  const health = await clientsHealth();
  const atRisk = clients.filter((c) => health.get(c.id)?.level === "risk").length;
  const watch = clients.filter((c) => health.get(c.id)?.level === "watch").length;
  return (
    <>
      <PageHead title={t("Clients")} sub={<>{t("{n} clients", { n: clients.length })}{atRisk > 0 && <> · <span className="font-bold text-bad">{t("{n} at risk", { n: atRisk })}</span></>}{watch > 0 && <> · <span className="font-semibold text-[#8a6a0a]">{t("{n} to watch", { n: watch })}</span></>}</>} />
      <AddPanel id="add-client" label={t("Add client")}>
        <form action={createClient}>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <input name="company" className="input" placeholder={t("Company or brand")} aria-label={t("Company or brand")} required />
            <input name="contact" className="input" placeholder={t("Contact person")} aria-label={t("Contact person")} required />
            <input name="phone" className="input" placeholder={t("Phone or WhatsApp")} aria-label={t("Phone or WhatsApp")} />
            <input name="city" className="input" placeholder={t("City")} aria-label={t("City")} />
            <input name="industry" className="input" placeholder={t("Industry")} aria-label={t("Industry")} />
          </div>
          <p className="mt-4 text-xs text-ink-2">{t("To give them a portal login, add an email and a first password:")}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <input name="email" type="email" className="input" placeholder={t("Email (optional)")} aria-label={t("Email (optional)")} />
            <input name="password" className="input" placeholder={t("First password (optional)")} aria-label={t("First password (optional)")} minLength={8} />
          </div>
          <div className="mt-3"><Submit>{t("Add client")}</Submit></div>
        </form>
      </AddPanel>
      <div>
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>{t("Client")}</th><th>{t("Contact")}</th><th>{t("Package")}</th><th>{t("Projects")}</th><th className="text-end">{t("Paid total")}</th><th className="text-end">{t("Unpaid")}</th><th>{t("Health")}</th><th>{t("Portal")}</th></tr></thead>
            <tbody>
              {clients.map((c) => {
                const paid = c.invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.totalUsd, 0);
                const unpaid = c.invoices.filter((i) => i.status === "SENT" || i.status === "OVERDUE").reduce((a, i) => a + i.totalUsd, 0);
                return (
                  <tr key={c.id} id={c.id} className="target:bg-yellow-l">
                    <td><Link href={`/admin/clients/${c.id}`} className="font-bold hover:text-orange">{c.company}</Link><span className="block text-xs text-ink-2">{[c.industry, c.city].filter(Boolean).join(" · ")}</span></td>
                    <td className="whitespace-nowrap">{c.contact}{c.phone && <a className="block text-xs font-bold text-good" dir="ltr" target="_blank" href={`https://wa.me/${c.phone.replace(/\D/g, "")}`}>{c.phone}</a>}</td>
                    <td>{c.subscriptions.map((s) => <span key={s.id} className="pill-t">{s.package.nameEn}</span>)}</td>
                    <td>{c.projects.map((p) => <Link key={p.id} href={`/admin/projects/${p.id}`} className="block text-xs font-semibold hover:text-orange">{p.title}</Link>)}</td>
                    <td className="num text-end">{usd(paid)}</td>
                    <td className={`num text-end ${unpaid ? "font-bold text-bad" : ""}`}>{usd(unpaid)}</td>
                    <td data-health={health.get(c.id)?.level}>{(() => {
                      const h = health.get(c.id);
                      if (!h) return null;
                      const why = h.reasons.map((r) => t(r.key, r.vars)).join(" · ");
                      return <><span className={`${HEALTH_PILL[h.level].pill} gap-1`} title={why}>{t(HEALTH_PILL[h.level].label)} <span className="num">{h.score}</span></span>{why && <span className="mt-1 block max-w-48 text-xs text-ink-2">{why}</span>}</>;
                    })()}</td>
                    <td>{c.user ? <span className="pill-g">{t("Active")}</span> : <span className="pill-k">{t("No login")}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
