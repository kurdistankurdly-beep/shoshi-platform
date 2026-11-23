import Link from "next/link";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { usd } from "@/lib/format";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";
import { allowance } from "@/lib/allowance";
import { AllowanceBars } from "@/components/app/AllowanceBars";

export default async function PortalHome() {
  const user = await requireClient();
  const { p: t, locale } = await getPortalDict();
  const h = t.home;
  const now = new Date();
  const monthPosts = await db.contentPost.findMany({ where: { clientId: user.client.id, date: { gte: new Date(now.getFullYear(), now.getMonth(), 1), lt: new Date(now.getFullYear(), now.getMonth() + 1, 1) } }, select: { format: true } });
  const [projects, invoices, subs, shoot, firsts] = await Promise.all([
    db.project.findMany({ where: { clientId: user.client.id, status: { not: "CANCELLED" } }, orderBy: [{ status: "asc" }, { dueDate: "asc" }] }),
    db.invoice.findMany({ where: { clientId: user.client.id, status: { in: ["SENT", "OVERDUE"] } }, orderBy: { dueAt: "asc" } }),
    db.subscription.findMany({ where: { clientId: user.client.id, active: true }, include: { package: true } }),
    db.shootRequest.findFirst({ where: { clientId: user.client.id, status: { in: ["REQUESTED", "CONFIRMED"] }, start: { gte: new Date() } }, orderBy: { start: "asc" } }),
    Promise.all([
      db.pushSub.count({ where: { userId: user.id } }),
      db.idea.count({ where: { clientId: user.client.id } }),
      db.shootRequest.count({ where: { clientId: user.client.id } }),
      db.ticket.count({ where: { clientId: user.client.id } }),
      db.fileAsset.count({ where: { clientId: user.client.id, kind: "brand" } }),
    ]),
  ]);
  // First steps, until they are all done. Dev-only clients get "ask in Support" instead of "book a shoot".
  const [pushes, ideas, shoots, tickets, brandFiles] = firsts;
  const kit = (user.client.brandKit as { colors?: string[] } | null) ?? {};
  const devOnly = projects.length > 0 && projects.every((p) => p.side === "DEV") && subs.length === 0;
  const steps: [boolean, string, string][] = [
    [!!kit.colors?.length || brandFiles > 0, t.start.brand, "/portal/brand"],
    [pushes > 0, t.start.push, "/portal/notifications"],
    [ideas > 0, t.start.idea, "/portal/ideas"],
    devOnly ? [tickets > 0, t.start.ticket, "/portal/support"] : [shoots > 0, t.start.shoot, "/portal/shoots"],
  ];
  const stepsDone = steps.filter(([d]) => d).length;
  const review = projects.filter((p) => p.status === "REVIEW");
  const active = projects.filter((p) => p.status !== "DELIVERED");
  return (
    <>
      <PageHead
        title={`${h.hi} ${user.client.company}`}
        sub={[h.inProgress(active.length), review.length ? h.waiting(review.length) : ""].filter(Boolean).join(locale === "en" ? ", " : "، ") + "."}
      >
        <Link href="/portal/ideas" className="btn-o btn-sm">{h.newIdea}</Link>
      </PageHead>
      {stepsDone < steps.length && (
        <section className="card mb-5 border-s-4 border-s-yellow" id="first-steps">
          <div className="card-title">{t.start.title} <span className="pill-y">{t.start.done.replace("{a}", String(stepsDone)).replace("{b}", String(steps.length))}</span></div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {steps.map(([done, label, href]) => (
              <li key={href}>
                <Link href={href} className={`flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-semibold ${done ? "text-ink-2 line-through" : "hover:border-teal"}`}>
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs ${done ? "bg-good text-white" : "border-2 border-line"}`} aria-hidden>{done ? "✓" : ""}</span>{label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-4">
          {projects.length === 0 && <Empty>{h.noProjects}</Empty>}
          {projects.map((p) => (
            <Link key={p.id} href={`/portal/projects/${p.id}`} className="card block transition hover:border-teal">
              <div className="card-title">
                <span>{p.title}</span>
                <span className="flex gap-2">
                  <span className={p.side === "DEV" ? "pill-o" : "pill-t"}>{t.side[p.side]}</span>
                  {p.status === "REVIEW" && <span className="pill-o">{h.needsReview}</span>}
                  {p.status === "DELIVERED" && <span className="pill-g">{h.delivered}</span>}
                </span>
              </div>
              <Stages side={p.side} stage={p.stage} labels={t.stages[p.side]} />
              <p className="mt-2 text-xs text-ink-2">{p.code} · {h.due} {dateIn(locale, p.dueDate)}</p>
            </Link>
          ))}
        </div>
        <div className="grid content-start gap-4">
          <div className="card">
            <div className="card-title">{h.nextShoot} {shoot && <span className={shoot.status === "CONFIRMED" ? "pill-g" : "pill-y"}>{t.shoot.status[shoot.status as "CONFIRMED" | "REQUESTED"]}</span>}</div>
            {shoot ? (
              <p className="text-sm"><b>{dateIn(locale, shoot.start, { weekday: "long", day: "numeric", month: "long" })}</b> · <span className="num">{String(shoot.start.getHours()).padStart(2, "0")}:00</span><span className="block text-ink-2">{shoot.location}</span></p>
            ) : <p className="text-sm text-ink-2">{h.noShoot}</p>}
            <Link href="/portal/shoots" className="btn-ghost btn-sm mt-3">{h.bookShoot}</Link>
          </div>
          <div className="card">
            <div className="card-title">{h.packages}</div>
            {subs.length === 0 ? <p className="text-sm text-ink-2">{h.noPackage} <Link href="/packages" className="font-bold text-orange">{h.seePackages}</Link></p> :
              subs.map((s) => <div key={s.id} className="flex justify-between py-1 text-sm"><b>{(locale === "ku" ? s.package.nameKu : locale === "ar" ? s.package.nameAr : null) || s.package.nameEn}</b><span className="num">{usd(s.priceUsd)} {h.perMonth}</span></div>)}
            {subs.length > 0 && <AllowanceBars rows={allowance(subs.map((s) => s.package), monthPosts)} label={{ reels: h.reels, designs: h.designs, of: h.usedOf, full: h.full, over: h.over }} />}
          </div>
          <div className="card">
            <div className="card-title">{h.toPay}</div>
            {invoices.length === 0 ? <p className="text-sm text-ink-2">{h.nothingToPay}</p> : (
              <table className="tbl"><tbody>
                {invoices.map((i) => (
                  <tr key={i.id}><td>{i.number}</td><td>{i.status === "OVERDUE" ? <span className="pill-r">{h.late}</span> : dateIn(locale, i.dueAt)}</td><td className="num text-end">{usd(i.totalUsd)}</td></tr>
                ))}
              </tbody></table>
            )}
            {invoices.length > 0 && <Link href="/portal/invoices" className="btn-o btn-sm mt-3">{h.payNow}</Link>}
          </div>
          <div className="card bg-yellow-l">
            <div className="card-title">{h.points} <span className="num text-2xl">{user.client.points}</span></div>
            <p className="text-sm text-ink-2">{h.pointsNote}</p>
          </div>
        </div>
      </div>
    </>
  );
}
