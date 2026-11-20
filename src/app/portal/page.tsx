import Link from "next/link";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { SIDE_LABEL } from "@/lib/constants";
import { day, usd } from "@/lib/format";

export default async function PortalHome() {
  const user = await requireClient();
  const [projects, invoices, subs] = await Promise.all([
    db.project.findMany({ where: { clientId: user.client.id, status: { not: "CANCELLED" } }, orderBy: [{ status: "asc" }, { dueDate: "asc" }] }),
    db.invoice.findMany({ where: { clientId: user.client.id, status: { in: ["SENT", "OVERDUE"] } }, orderBy: { dueAt: "asc" } }),
    db.subscription.findMany({ where: { clientId: user.client.id, active: true }, include: { package: true } }),
  ]);
  const review = projects.filter((p) => p.status === "REVIEW");
  const active = projects.filter((p) => p.status !== "DELIVERED");
  return (
    <>
      <PageHead
        title={`Hi ${user.client.company}`}
        sub={`${active.length} project${active.length === 1 ? "" : "s"} in progress${review.length ? `, ${review.length} waiting for your approval` : ""}.`}
      >
        <Link href="/portal/ideas" className="btn-o btn-sm">Send a new idea</Link>
      </PageHead>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-4">
          {projects.length === 0 && <Empty>No projects yet. Send us an idea and we will start.</Empty>}
          {projects.map((p) => (
            <Link key={p.id} href={`/portal/projects/${p.id}`} className="card block transition hover:border-teal">
              <div className="card-title">
                <span>{p.title}</span>
                <span className="flex gap-2">
                  <span className={p.side === "DEV" ? "pill-o" : "pill-t"}>{SIDE_LABEL[p.side]}</span>
                  {p.status === "REVIEW" && <span className="pill-o">Needs your review</span>}
                  {p.status === "DELIVERED" && <span className="pill-g">Delivered</span>}
                </span>
              </div>
              <Stages side={p.side} stage={p.stage} />
              <p className="mt-2 text-xs text-ink-2">{p.code} · Due {day(p.dueDate)}</p>
            </Link>
          ))}
        </div>
        <div className="grid content-start gap-4">
          <div className="card">
            <div className="card-title">My packages</div>
            {subs.length === 0 ? <p className="text-sm text-ink-2">No monthly package. <Link href="/packages" className="font-bold text-orange">See packages</Link></p> :
              subs.map((s) => <div key={s.id} className="flex justify-between py-1 text-sm"><b>{s.package.nameEn}</b><span className="num">{usd(s.priceUsd)} / month</span></div>)}
          </div>
          <div className="card">
            <div className="card-title">To pay</div>
            {invoices.length === 0 ? <p className="text-sm text-ink-2">Nothing to pay. Thank you.</p> : (
              <table className="tbl"><tbody>
                {invoices.map((i) => (
                  <tr key={i.id}><td>{i.number}</td><td>{i.status === "OVERDUE" ? <span className="pill-r">Late</span> : day(i.dueAt)}</td><td className="num text-end">{usd(i.totalUsd)}</td></tr>
                ))}
              </tbody></table>
            )}
            {invoices.length > 0 && <Link href="/portal/invoices" className="btn-o btn-sm mt-3">Pay now</Link>}
          </div>
          <div className="card bg-yellow-l">
            <div className="card-title">Loyalty points <span className="num text-2xl">{user.client.points}</span></div>
            <p className="text-sm text-ink-2">You earn 1 point for every $10. 500 points = a free reel.</p>
          </div>
        </div>
      </div>
    </>
  );
}
