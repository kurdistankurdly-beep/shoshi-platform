import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { iqd, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { CONTACT, shoshiWhatsApp } from "@/lib/contact";
import { msg, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { offerState, type OfferLine } from "@/lib/proposals";
import { PrintButton } from "@/app/invoice/[id]/PrintButton";
import { AcceptForm } from "./AcceptForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Price offer · Shoshi", robots: { index: false, follow: false } };

/* A price offer the client opens from a private link (no login). Printable; accepted with one tap. */
export default async function PublicOffer({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await db.proposal.findUnique({ where: { token } });
  if (!p) notFound();
  const { t, dayFull, dir, locale } = await getAdminT();
  // The first time someone who is not on the team opens it, tell the team.
  const viewer = await currentUser();
  if (!p.viewedAt && (!viewer || viewer.role === "CLIENT")) {
    await db.proposal.update({ where: { id: p.id }, data: { viewedAt: new Date() } });
    await notifyRoles(["OWNER", "MANAGER"], msg(k("{name} opened price offer {number}"), { name: p.clientName, number: p.number }), p.leadId ? `/admin/strategy/offer/${p.leadId}` : "/admin/strategy");
  }
  const st = offerState(p, new Date());
  const items = p.items as OfferLine[];
  const langs = [["en", "EN"], ["ku", "کوردی"], ["ar", "عربي"]] as const;
  return (
    <div dir={dir} className="min-h-screen bg-panel py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-4 print:hidden">
        <div className="flex gap-1">{langs.map(([l, n]) => <a key={l} href={`?lang=${l}`} className={`rounded-full border px-3 py-1 text-xs font-bold ${locale === l ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>{n}</a>)}</div>
        <PrintButton label={t("Print or save PDF")} />
      </div>
      <article className="relative mx-auto min-h-[297mm] max-w-[210mm] overflow-hidden bg-white p-[16mm] shadow-xl print:shadow-none">
        <i className="absolute inset-y-0 start-0 w-2 bg-teal" /><i className="absolute inset-y-0 end-0 w-2 bg-orange" />
        <header className="flex items-start justify-between">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-color.png" alt="Shoshi" className="h-16" />
          <div className="text-end">
            <h1 className="text-4xl font-black tracking-tight">{t("PRICE OFFER")}</h1>
            <div className="num text-lg font-bold text-orange">{p.number}</div>
          </div>
        </header>

        <section className="mt-10 grid grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("From")}</div>
            <b>{t("Shoshi Production and Dev")}</b>
            <p>{t("Erbil, Kurdistan Region, Iraq")}</p>
            <p dir="ltr" className="text-start">{CONTACT.phone}</p>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("For")}</div>
            <b>{p.clientName}</b>
          </div>
          <div className="text-end">
            <div><span className="text-ink-2">{t("Date")} </span><b>{dayFull(p.createdAt)}</b></div>
            <div><span className="text-ink-2">{t("Valid until")} </span><b>{dayFull(p.validUntil)}</b></div>
          </div>
        </section>

        <table className="mt-10 w-full text-sm">
          <thead>
            <tr className="border-b-2 border-ink text-xs uppercase tracking-wide text-ink-2">
              <th className="py-2 text-start">{t("Description")}</th><th className="w-16 py-2 text-end">{t("Qty")}</th><th className="w-28 py-2 text-end">{t("Price")}</th><th className="w-28 py-2 text-end">{t("Total")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((l, i) => (
              <tr key={i} className="border-b border-line">
                <td className="py-3" dir="auto">{l.text}</td>
                <td className="num py-3 text-end">{l.qty}</td>
                <td className="num py-3 text-end">{usd(l.priceUsd)}</td>
                <td className="num py-3 text-end font-semibold">{usd(l.priceUsd * l.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-sm text-sm">
            {p.note && <><div className="text-xs font-bold uppercase tracking-wide text-ink-2">{t("Note")}</div><p dir="auto" className="whitespace-pre-line">{p.note}</p></>}
            <div className="mt-4 text-xs font-bold uppercase tracking-wide text-ink-2">{t("How to pay")}</div>
            <p>{t("FIB, Qi Card, ZainCash, bank transfer or cash at our office.")}</p>
          </div>
          <div className="w-64 rounded-2xl bg-ink p-5 text-white">
            <div className="flex justify-between text-sm text-[#cfd6da]"><span>{t("Total")}</span><span>USD</span></div>
            <div className="num text-3xl font-black text-yellow">{usd(p.totalUsd)}</div>
            <div className="num text-sm text-[#cfd6da]">≈ {iqd(p.totalUsd)}</div>
          </div>
        </div>

        <section className="mt-10">
          {st === "accepted" ? (
            <div className="inline-block -rotate-3 rounded-xl border-4 border-good px-4 py-2 text-xl font-black text-good">{t("ACCEPTED")} · {p.acceptedBy} · {dayFull(p.acceptedAt)}</div>
          ) : st === "expired" ? (
            <p className="rounded-2xl bg-bad-l p-4 font-semibold text-bad">{t("This offer has ended. Please ask us for a new one.")} <a className="underline" href={shoshiWhatsApp(p.number)}>WhatsApp</a></p>
          ) : (
            <AcceptForm token={p.token} t={{ title: t("Happy with this offer? Write your name and accept it."), name: t("Your name"), accept: t("Accept the offer"), sending: t("Sending…"), thanks: t("Thank you! We will call you today to plan the next steps.") }} />
          )}
          <p className="mt-4 text-sm text-ink-2 print:hidden">{t("Questions?")} <a className="font-bold text-teal-d" href={shoshiWhatsApp(`${t("About price offer")} ${p.number}`)}>{t("Message us on WhatsApp")}</a></p>
        </section>
      </article>
    </div>
  );
}
