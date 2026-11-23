import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Kpi } from "@/components/app/Charts";
import { Submit } from "@/components/app/Submit";
import { addSubscription, stopSubscription, updateClient } from "@/app/actions/admin";
import { projectProfits } from "@/lib/finance";
import { INVOICE_STATUS_LABEL, POST_STATUS_LABEL, PROJECT_STATUS_LABEL, SIDE_LABEL } from "@/lib/constants";
import { day, dayFull, usd } from "@/lib/format";
import { LoginCard } from "./LoginCard";

export const metadata = { title: "Client" };
const PILL: Record<string, string> = { PAID: "pill-g", OVERDUE: "pill-r", SENT: "pill-y", DRAFT: "pill-k", CANCELLED: "pill-k" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const c = await db.client.findUnique({
    where: { id },
    include: {
      user: true,
      projects: { orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { issuedAt: "desc" } },
      subscriptions: { include: { package: true }, orderBy: { startDate: "desc" } },
      ideas: { orderBy: { createdAt: "desc" }, take: 5 },
      contentPosts: { where: { date: { gte: new Date(Date.now() - 31 * 864e5) } }, orderBy: { date: "asc" } },
      _count: { select: { files: true } },
    },
  });
  if (!c) notFound();
  const [profits, packages] = await Promise.all([
    projectProfits().then((all) => all.filter((p) => c.projects.some((x) => x.id === p.id))),
    db.package.findMany({ where: { active: true }, orderBy: [{ side: "asc" }, { sortOrder: "asc" }] }),
  ]);
  const paid = c.invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.totalUsd, 0);
  const unpaid = c.invoices.filter((i) => i.status === "SENT" || i.status === "OVERDUE").reduce((a, i) => a + i.totalUsd, 0);
  const profit = profits.reduce((a, p) => a + p.profit, 0);
  const monthly = c.subscriptions.filter((s) => s.active).reduce((a, s) => a + s.priceUsd, 0);
  const wa = c.phone ? `https://wa.me/${c.phone.replace(/\D/g, "")}` : null;
  const site = process.env.SITE_URL ?? "http://localhost:3000";

  return (
    <>
      <Link href="/admin/clients" className="text-sm font-bold text-teal-d hover:underline">← All clients</Link>
      <PageHead title={c.company} sub={[c.contact, c.industry, c.city, `client since ${dayFull(c.createdAt)}`].filter(Boolean).join(" · ")}>
        {wa && <a href={wa} target="_blank" className="btn-t btn-sm">WhatsApp {c.contact}</a>}
        <Link href={`/admin/content?client=${c.id}`} className="btn-ghost btn-sm">Content plan</Link>
      </PageHead>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Paid so far" value={usd(paid)} good />
        <Kpi label="Waiting to be paid" value={usd(unpaid)} accent="border-t-orange" good={!unpaid} delta={unpaid ? "Send a reminder" : "All paid"} />
        <Kpi label="Profit from projects" value={usd(profit)} accent="border-t-yellow" good={profit >= 0} delta={`${profits.length} projects`} />
        <Kpi label="Monthly package" value={monthly ? usd(monthly) : "None"} accent="border-t-ink" good delta={`${c.points} loyalty points`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-5">
          <div className="card overflow-x-auto">
            <div className="card-title">Projects</div>
            {!profits.length ? <p className="text-sm text-ink-2">No projects yet.</p> : (
              <table className="tbl">
                <thead><tr><th>Project</th><th>Status</th><th>Due</th><th className="text-end">Price</th><th className="text-end">Profit</th></tr></thead>
                <tbody>
                  {c.projects.map((p) => {
                    const m = profits.find((x) => x.id === p.id);
                    return (
                      <tr key={p.id}>
                        <td><Link href={`/admin/projects/${p.id}`} className="font-semibold hover:text-orange">{p.code} {p.title}</Link><span className="block text-xs text-ink-2">{SIDE_LABEL[p.side]}</span></td>
                        <td>{PROJECT_STATUS_LABEL[p.status]}</td>
                        <td>{day(p.dueDate)}</td>
                        <td className="num text-end">{p.priceUsd ? usd(p.priceUsd) : "In package"}</td>
                        <td className={`num text-end ${m && m.profit < 0 ? "text-bad" : ""}`}>{m && p.priceUsd ? usd(m.profit) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          <div className="card overflow-x-auto">
            <div className="card-title">Invoices</div>
            {!c.invoices.length ? <p className="text-sm text-ink-2">No invoices yet.</p> : (
              <table className="tbl">
                <tbody>
                  {c.invoices.map((i) => (
                    <tr key={i.id}>
                      <td><a href={`/invoice/${i.id}`} target="_blank" className="font-semibold hover:text-orange">{i.number}</a></td>
                      <td>{dayFull(i.issuedAt)}</td>
                      <td className="num text-end">{usd(i.totalUsd)}</td>
                      <td><span className={PILL[i.status]}>{INVOICE_STATUS_LABEL[i.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="card">
              <div className="card-title">Latest ideas</div>
              {!c.ideas.length ? <p className="text-sm text-ink-2">No ideas sent.</p> : c.ideas.map((i) => <Link key={i.id} href="/admin/ideas" className="block py-1 text-sm hover:text-orange">{i.title} <span className="text-xs text-ink-2">· {day(i.createdAt)}</span></Link>)}
            </div>
            <div className="card">
              <div className="card-title">Posts this month</div>
              {!c.contentPosts.length ? <p className="text-sm text-ink-2">No content plan.</p> : c.contentPosts.slice(0, 6).map((p) => <div key={p.id} className="flex justify-between py-1 text-sm"><span>{p.title}</span><span className="text-xs text-ink-2">{POST_STATUS_LABEL[p.status]}</span></div>)}
            </div>
          </div>
        </div>

        <div className="grid content-start gap-5">
          <LoginCard id={c.id} email={c.email} phone={c.phone} hasLogin={!!c.user} site={site} />
          <div className="card">
            <div className="card-title">Packages</div>
            {c.subscriptions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                <span><b className={s.active ? "" : "text-ink-2 line-through"}>{s.package.nameEn}</b> <span className="text-xs text-ink-2">{usd(s.priceUsd)}/month since {day(s.startDate)}</span></span>
                {s.active && <form action={stopSubscription}><input type="hidden" name="id" value={s.id} /><button className="text-xs text-ink-2 hover:text-bad">Stop</button></form>}
              </div>
            ))}
            <form action={addSubscription} className="mt-2 grid gap-2 border-t border-line pt-2">
              <input type="hidden" name="clientId" value={c.id} />
              <select name="packageId" className="input" aria-label="Package" required>{packages.map((p) => <option key={p.id} value={p.id}>{p.nameEn} ({SIDE_LABEL[p.side]})</option>)}</select>
              <div className="flex gap-2"><input name="priceUsd" type="number" className="input" placeholder="Price (empty = package price)" aria-label="Price" /><Submit className="btn-k btn-sm">Add</Submit></div>
            </form>
          </div>
          <form action={updateClient} className="card grid gap-2">
            <div className="card-title">Details and notes</div>
            <input type="hidden" name="id" value={c.id} />
            <input name="company" defaultValue={c.company} className="input" aria-label="Company" required />
            <input name="contact" defaultValue={c.contact} className="input" aria-label="Contact person" required />
            <div className="grid grid-cols-2 gap-2">
              <input name="phone" defaultValue={c.phone ?? ""} className="input" placeholder="Phone" aria-label="Phone" dir="ltr" />
              <input name="email" defaultValue={c.email ?? ""} className="input" placeholder="Email" aria-label="Email" dir="ltr" />
              <input name="city" defaultValue={c.city ?? ""} className="input" placeholder="City" aria-label="City" />
              <input name="industry" defaultValue={c.industry ?? ""} className="input" placeholder="Industry" aria-label="Industry" />
            </div>
            <label className="text-xs font-semibold text-ink-2">Loyalty points <input name="points" type="number" min={0} defaultValue={c.points} className="input mt-1" /></label>
            <textarea name="notes" defaultValue={c.notes ?? ""} className="input min-h-24" placeholder="Private notes: likes, dislikes, best time to call…" aria-label="Notes" />
            <Submit className="btn-d btn-sm justify-self-start">Save</Submit>
            <p className="text-xs text-ink-2">{c._count.files} files · <Link className="text-teal-d" href={`/admin/search?q=${encodeURIComponent(c.company)}`}>search everything</Link></p>
          </form>
        </div>
      </div>
    </>
  );
}
