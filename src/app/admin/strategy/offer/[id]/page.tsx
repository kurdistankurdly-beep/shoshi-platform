import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";
import { usd } from "@/lib/format";
import { offerState } from "@/lib/proposals";
import { LEAD_STAGE_LABEL } from "@/lib/constants";
import { deleteProposal } from "@/app/actions/proposals";
import { OfferForm } from "./OfferForm";

export const metadata = { title: "Price offer" };
const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const STATE: Record<string, [string, string]> = { sent: ["pill-k", k("Sent")], seen: ["pill-y", k("Opened by the client")], accepted: ["pill-g", k("Accepted")], expired: ["pill-r", k("Ended")] };

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const L = await getAdminT();
  const { t, dir } = L;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead) notFound();
  const [offers, packages] = await Promise.all([
    db.proposal.findMany({ where: { leadId: id }, orderBy: { createdAt: "desc" } }),
    db.package.findMany({ where: { active: true }, select: { nameEn: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const now = new Date();
  return (
    <>
      <Link href="/admin/strategy#pipeline" className="text-sm font-bold text-teal-d hover:underline">{dir === "rtl" ? "→" : "←"} {t("Sales pipeline")}</Link>
      <PageHead title={t("Price offer for {name}", { name: lead.name })} sub={[lead.service, t(LEAD_STAGE_LABEL[lead.stage]), lead.phone].filter(Boolean).join(" · ")} />
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <OfferForm
          leadId={lead.id} clientName={lead.company || lead.name}
          suggestions={[...packages.map((p) => p.nameEn), "Video shoot (half day)", "Reel editing", "Drone footage", "Logo and brand identity", "Website", "Mobile app", "Travel outside Erbil"]}
          t={{ title: t("New price offer"), client: t("For (shown on the offer)"), what: t("What"), qty: t("Qty"), price: t("Price"), days: t("Valid for (days)"), note: t("Note for the client (optional)"), notePh: t("What is included, timing, payment in two parts…"), make: t("Make the offer"), made: t("Offer {n} is ready. Send it below."), total: t("Total"), more: t("Add a line") }}
        />
        <section className="card self-start">
          <div className="card-title">{t("Offers sent")}</div>
          {!offers.length ? <p className="text-sm text-ink-2">{t("No offers yet.")}</p> : (
            <ul className="divide-y divide-line text-sm">
              {offers.map((o) => {
                const st = offerState(o, now);
                const url = `${SITE_URL}/p/${o.token}`;
                const wa = lead.phone ? `https://wa.me/${lead.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`${t("Hello {name}, here is your price offer from Shoshi:", { name: lead.name })} ${url}`)}` : null;
                return (
                  <li key={o.id} className="py-3" data-offer={o.number}>
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="num">{o.number}</b><b className="num" dir="ltr">{usd(o.totalUsd)}</b>
                      <span className={STATE[st][0]}>{t(STATE[st][1])}</span>
                      <span className="text-xs text-ink-2">{t("until {d}", { d: L.day(o.validUntil) })}</span>
                    </div>
                    {o.acceptedAt && <p className="mt-1 text-xs font-semibold text-good">{t("Accepted by {name} on {d}", { name: o.acceptedBy ?? "", d: L.dateTime(o.acceptedAt) })}</p>}
                    {o.viewedAt && !o.acceptedAt && <p className="mt-1 text-xs text-ink-2">{t("Opened {d}", { d: L.dateTime(o.viewedAt) })}</p>}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a href={`/p/${o.token}`} target="_blank" className="btn-ghost btn-sm">{t("Open")}</a>
                      {wa && <a href={wa} target="_blank" rel="noopener" className="btn-o btn-sm">{t("Send on WhatsApp")}</a>}
                      {!o.acceptedAt && <form action={deleteProposal}><input type="hidden" name="id" value={o.id} /><button data-confirm="" className="text-xs font-bold text-bad hover:underline">{t("Delete")}</button></form>}
                    </div>
                    <input readOnly value={url} dir="ltr" className="input mt-2 py-1.5 text-xs" aria-label={t("Link")} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
