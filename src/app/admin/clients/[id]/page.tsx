import { periodOf } from "@/lib/money";
import Link from "next/link";
import { allowance } from "@/lib/allowance";
import { AllowanceBars } from "@/components/app/AllowanceBars";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Kpi } from "@/components/app/Charts";
import { Submit } from "@/components/app/Submit";
import { addSubscription, stopSubscription, updateClient } from "@/app/actions/admin";
import { projectProfits } from "@/lib/finance";
import { INVOICE_STATUS_LABEL, POST_STATUS_LABEL, POST_STATUS_PILL, PROJECT_STATUS_LABEL, SIDE_LABEL } from "@/lib/constants";
import { usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { LoginCard } from "./LoginCard";
import { clientsHealth } from "@/lib/health-data";
import { HEALTH_PILL } from "@/lib/health";

export const metadata = { title: "Client" };
const PILL: Record<string, string> = { PAID: "pill-g", OVERDUE: "pill-r", SENT: "pill-y", DRAFT: "pill-k", CANCELLED: "pill-k" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const A = await getAdminT();
  const { t, day, dayFull } = A;
  const { id } = await params;
  const c = await db.client.findUnique({
    where: { id },
    include: {
      user: true,
      projects: { orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { issuedAt: "desc" } },
      subscriptions: { include: { package: true }, orderBy: { startDate: "desc" } },
      ideas: { orderBy: { createdAt: "desc" }, take: 5 },
      contentPosts: { where: { date: { gte: new Date(new Date().getFullYear(), new Date().getMonth() - 1, new Date().getDate()) } }, orderBy: { date: "asc" } },
      _count: { select: { files: true } },
    },
  });
  if (!c) notFound();
  const health = (await clientsHealth(c.id)).get(c.id);
  const [profits, packages] = await Promise.all([
    projectProfits().then((all) => all.filter((p) => c.projects.some((x) => x.id === p.id))),
    db.package.findMany({ where: { active: true }, orderBy: [{ side: "asc" }, { sortOrder: "asc" }] }),
  ]);
  const paid = c.invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.totalUsd, 0);
  const unpaid = c.invoices.filter((i) => i.status === "SENT" || i.status === "OVERDUE").reduce((a, i) => a + i.totalUsd, 0);
  const profit = profits.reduce((a, p) => a + p.profit, 0);
  const monthly = c.subscriptions.filter((s) => s.active).reduce((a, s) => a + s.priceUsd, 0);
  const now = new Date();
  const thisMonth = c.contentPosts.filter((p) => p.date.getFullYear() === now.getFullYear() && p.date.getMonth() === now.getMonth());
  const usage = allowance(c.subscriptions.filter((s) => s.active).map((s) => s.package), thisMonth);
  const wa = c.phone ? `https://wa.me/${c.phone.replace(/\D/g, "")}` : null;
  const site = process.env.SITE_URL ?? "http://localhost:3000";

  return (
    <>
      <Link href="/admin/clients" className="text-sm font-bold text-teal-d hover:underline">{A.dir === "rtl" ? "→" : "←"} {t("All clients")}</Link>
      <PageHead title={c.company} sub={[c.contact, c.industry, c.city, t("client since {d}", { d: dayFull(c.createdAt) })].filter(Boolean).join(" · ")}>
        {wa && <a href={wa} target="_blank" className="btn-t btn-sm">{t("WhatsApp {name}", { name: c.contact })}</a>}
        <Link href={`/admin/content?client=${c.id}`} className="btn-ghost btn-sm">{t("Content plan")}</Link>
        <Link href={`/recap/${c.id}/${periodOf(new Date())}`} className="btn-ghost btn-sm">{t("Monthly recap")}</Link>
      </PageHead>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t("Paid so far")} value={usd(paid)} good />
        <Kpi label={t("Waiting to be paid")} value={usd(unpaid)} accent="border-t-orange" good={!unpaid} delta={unpaid ? t("Send a reminder") : t("All paid")} />
        <Kpi label={t("Profit from projects")} value={usd(profit)} accent="border-t-yellow" good={profit >= 0} delta={t("{n} projects", { n: profits.length })} />
        <Kpi label={t("Monthly package")} value={monthly ? usd(monthly) : t("None")} accent="border-t-ink" good delta={t("{n} loyalty points", { n: c.points })} />
      </div>

      {health && health.level !== "good" && (
        <div className={`card mt-5 border-s-4 ${health.level === "risk" ? "border-s-bad" : "border-s-yellow"}`} id="health">
          <div className="card-title">{t("Client health")} <span className={`${HEALTH_PILL[health.level].pill} gap-1`}>{t(HEALTH_PILL[health.level].label)} {health.score}</span></div>
          <ul className="list-disc ps-5 text-sm">{health.reasons.map((r) => <li key={r.key}>{t(r.key, r.vars)}</li>)}</ul>
          <p className="mt-2 text-sm text-ink-2">{t("A short call or a visit usually helps more than a message.")}</p>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-5">
          <div className="card overflow-x-auto">
            <div className="card-title">{t("Projects")}</div>
            {!profits.length ? <p className="text-sm text-ink-2">{t("No projects yet.")}</p> : (
              <table className="tbl">
                <thead><tr><th>{t("Project")}</th><th>{t("Status")}</th><th>{t("Due")}</th><th className="text-end">{t("Price")}</th><th className="text-end">{t("Profit")}</th></tr></thead>
                <tbody>
                  {c.projects.map((p) => {
                    const m = profits.find((x) => x.id === p.id);
                    return (
                      <tr key={p.id}>
                        <td><Link href={`/admin/projects/${p.id}`} className="font-semibold hover:text-orange">{p.code} {p.title}</Link><span className="block text-xs text-ink-2">{t(SIDE_LABEL[p.side])}</span></td>
                        <td>{t(PROJECT_STATUS_LABEL[p.status])}</td>
                        <td>{day(p.dueDate)}</td>
                        <td className="num text-end">{p.priceUsd ? usd(p.priceUsd) : t("In package")}</td>
                        <td className={`num text-end ${m && m.profit < 0 ? "text-bad" : ""}`}>{m && p.priceUsd ? usd(m.profit) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          <div className="card overflow-x-auto">
            <div className="card-title">{t("Invoices")}</div>
            {!c.invoices.length ? <p className="text-sm text-ink-2">{t("No invoices yet.")}</p> : (
              <table className="tbl">
                <tbody>
                  {c.invoices.map((i) => (
                    <tr key={i.id}>
                      <td><a href={`/invoice/${i.id}`} target="_blank" className="font-semibold hover:text-orange">{i.number}</a></td>
                      <td>{dayFull(i.issuedAt)}</td>
                      <td className="num text-end">{usd(i.totalUsd)}</td>
                      <td><span className={PILL[i.status]}>{t(INVOICE_STATUS_LABEL[i.status])}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="card">
              <div className="card-title">{t("Latest ideas")}</div>
              {!c.ideas.length ? <p className="text-sm text-ink-2">{t("No ideas sent.")}</p> : c.ideas.map((i) => <Link key={i.id} href="/admin/ideas" className="block py-1 text-sm hover:text-orange">{i.title} <span className="text-xs text-ink-2">· {day(i.createdAt)}</span></Link>)}
            </div>
            <div className="card">
              <div className="card-title">{t("Posts this month")}</div>
              {!c.contentPosts.length ? <p className="text-sm text-ink-2">{t("No content plan.")}</p> : c.contentPosts.slice(0, 6).map((p) => <div key={p.id} className="flex items-center justify-between gap-2 py-1 text-sm"><span className="min-w-0 truncate">{p.title}</span><span className={`${POST_STATUS_PILL[p.status]} shrink-0`}>{t(POST_STATUS_LABEL[p.status])}</span></div>)}
            </div>
          </div>
        </div>

        <div className="grid content-start gap-5">
          <LoginCard
            id={c.id} email={c.email} phone={c.phone} hasLogin={!!c.user} site={site}
            text={{
              title: t("Portal login"), active: t("Active"), none: t("No login"), newFor: t("New password for {email}:"), once: t("It is shown only once. Send it now:"), wa: t("Send by WhatsApp"), copy: t("Copy message"),
              forgot: t("Client forgot the password? Make a new one and send it by WhatsApp."), give: t("Give this client their own portal to follow projects, approve work and pay."),
              emailPh: t("Client email"), reset: t("Make a new password"), create: t("Create login"),
              msg: t("Hello! Your Shoshi client portal is ready.\nOpen: {site}/login\nEmail: {email}\nPassword: {password}\nPlease change the password in \"My profile\" after you log in."),
            }}
          />
          <div className="card">
            <div className="card-title">{t("Packages")}</div>
            {c.subscriptions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                <span><b className={s.active ? "" : "text-ink-2 line-through"}>{s.package.nameEn}</b> <span className="text-xs text-ink-2">{t("{v}/month since {d}", { v: usd(s.priceUsd), d: day(s.startDate) })}</span></span>
                {s.active && <form action={stopSubscription}><input type="hidden" name="id" value={s.id} /><button className="text-xs text-ink-2 hover:text-bad">{t("Stop")}</button></form>}
              </div>
            ))}
            <AllowanceBars rows={usage} label={{ reels: t("Reels this month"), designs: t("Designs this month"), of: t("{a} of {b}"), full: t("All used"), over: t("Extra") }} />
            <form action={addSubscription} className="mt-2 grid gap-2 border-t border-line pt-2">
              <input type="hidden" name="clientId" value={c.id} />
              <select name="packageId" className="input" aria-label={t("Package")} required>{packages.map((p) => <option key={p.id} value={p.id}>{p.nameEn} ({t(SIDE_LABEL[p.side])})</option>)}</select>
              <div className="flex gap-2"><input name="priceUsd" type="number" className="input" placeholder={t("Price (empty = package price)")} aria-label={t("Price")} /><Submit className="btn-k btn-sm">{t("Add")}</Submit></div>
            </form>
          </div>
          <form action={updateClient} className="card grid gap-2">
            <div className="card-title">{t("Details and notes")}</div>
            <input type="hidden" name="id" value={c.id} />
            <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Company or brand")} <input name="company" defaultValue={c.company} className="input text-sm font-normal text-ink" required /></label>
            <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Contact person")} <input name="contact" defaultValue={c.contact} className="input text-sm font-normal text-ink" required /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Phone")} <input name="phone" defaultValue={c.phone ?? ""} className="input text-sm font-normal text-ink" dir="ltr" /></label>
              <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Email")} <input name="email" defaultValue={c.email ?? ""} className="input text-sm font-normal text-ink" dir="ltr" /></label>
              <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("City")} <input name="city" defaultValue={c.city ?? ""} className="input text-sm font-normal text-ink" /></label>
              <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Industry")} <input name="industry" defaultValue={c.industry ?? ""} className="input text-sm font-normal text-ink" /></label>
            </div>
            <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Loyalty points")} <input name="points" type="number" min={0} defaultValue={c.points} className="input text-sm font-normal text-ink" /></label>
            <label className="grid gap-1 text-xs font-semibold text-ink-2">{t("Notes")} <textarea name="notes" defaultValue={c.notes ?? ""} className="input min-h-24 text-sm font-normal text-ink" placeholder={t("Private notes: likes, dislikes, best time to call…")} /></label>
            <Submit className="btn-d btn-sm justify-self-start">{t("Save")}</Submit>
            <p className="text-xs text-ink-2">{t("{n} files", { n: c._count.files })} · <Link className="text-teal-d" href={`/admin/search?q=${encodeURIComponent(c.company)}`}>{t("search everything")}</Link></p>
          </form>
        </div>
      </div>
    </>
  );
}
