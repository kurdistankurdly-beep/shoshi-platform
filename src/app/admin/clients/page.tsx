import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { createClient } from "@/app/actions/admin";
import { usd } from "@/lib/format";

export const metadata = { title: "Clients" };

export default async function Clients() {
  await requireAdmin();
  const clients = await db.client.findMany({
    include: { projects: true, invoices: true, subscriptions: { where: { active: true }, include: { package: true } }, user: true },
    orderBy: { company: "asc" },
  });
  return (
    <>
      <PageHead title="Clients" sub={`${clients.length} clients`} />
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Client</th><th>Contact</th><th>Package</th><th>Projects</th><th className="text-end">Paid total</th><th className="text-end">Unpaid</th><th>Portal</th></tr></thead>
            <tbody>
              {clients.map((c) => {
                const paid = c.invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.totalUsd, 0);
                const unpaid = c.invoices.filter((i) => i.status === "SENT" || i.status === "OVERDUE").reduce((a, i) => a + i.totalUsd, 0);
                return (
                  <tr key={c.id} id={c.id} className="target:bg-yellow-l">
                    <td><Link href={`/admin/clients/${c.id}`} className="font-bold hover:text-orange">{c.company}</Link><span className="block text-xs text-ink-2">{[c.industry, c.city].filter(Boolean).join(" · ")}</span></td>
                    <td>{c.contact}{c.phone && <a className="block text-xs font-bold text-good" target="_blank" href={`https://wa.me/${c.phone.replace(/\D/g, "")}`}>{c.phone}</a>}</td>
                    <td>{c.subscriptions.map((s) => <span key={s.id} className="pill-t">{s.package.nameEn}</span>)}</td>
                    <td>{c.projects.map((p) => <Link key={p.id} href={`/admin/projects/${p.id}`} className="block text-xs font-semibold hover:text-orange">{p.title}</Link>)}</td>
                    <td className="num text-end">{usd(paid)}</td>
                    <td className={`num text-end ${unpaid ? "font-bold text-bad" : ""}`}>{usd(unpaid)}</td>
                    <td>{c.user ? <span className="pill-g">Active</span> : <span className="pill-k">No login</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <form action={createClient} className="card self-start">
          <div className="card-title">Add client</div>
          <input name="company" className="input" placeholder="Company or brand" aria-label="Company" required />
          <input name="contact" className="input mt-2" placeholder="Contact person" aria-label="Contact" required />
          <input name="phone" className="input mt-2" placeholder="Phone / WhatsApp" aria-label="Phone" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input name="city" className="input" placeholder="City" aria-label="City" />
            <input name="industry" className="input" placeholder="Industry" aria-label="Industry" />
          </div>
          <p className="mt-3 text-xs text-ink-2">To give them a portal login, add an email and a first password:</p>
          <input name="email" type="email" className="input mt-2" placeholder="Email (optional)" aria-label="Email" />
          <input name="password" className="input mt-2" placeholder="First password (optional)" aria-label="Password" minLength={8} />
          <div className="mt-3"><Submit>Add client</Submit></div>
        </form>
      </div>
    </>
  );
}
