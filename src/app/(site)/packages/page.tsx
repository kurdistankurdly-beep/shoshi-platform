import { SHOW_PACKAGES } from "@/lib/site-flags";
import { pageMeta } from "@/lib/og";
import Link from "next/link";
import type { Side } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict, sideName } from "@/lib/i18n";
import { PackageCard } from "@/components/site/PackageCard";
import { Offers } from "@/components/site/Offers";
import { Faq } from "@/components/site/Faq";
import { PackageFit } from "@/components/site/PackageFit";
import { DICTS } from "@/lib/i18n";
import { JsonLd } from "@/components/site/JsonLd";
import { pick } from "@/lib/i18n";
import { PageHead } from "@/components/site/PageHead";

export const dynamic = "force-dynamic";
export const metadata = { ...pageMeta("Packages and offers", "Clear monthly and one-off packages for video, design, websites and apps. Compare and pick the one that fits."), ...(SHOW_PACKAGES ? {} : { robots: { index: false } }) };

export default async function Packages({ searchParams }: { searchParams: Promise<{ side?: string }> }) {
  const { t, locale } = await getDict();
  const sp = (await searchParams).side?.toUpperCase();
  const side: Side = sp === "DEV" || sp === "BOTH" ? sp : "PRODUCTION";
  const all = await db.package.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  const packages = all.filter((p) => p.side === side);
  const d = DICTS[locale];
  const priceText = (p: (typeof all)[number]) => p.priceUsd == null ? d.askQuote
    : `${p.priceUnit === "from" ? d.from + " " : ""}$${p.priceUsd.toLocaleString("en-US")}${p.priceUnit === "month" ? " " + d.perMonth : p.priceUnit === "event" ? " " + d.perEvent : ""}`;
  const fitList = all.map((p) => ({
    slug: p.slug, side: p.side, priceUsd: p.priceUsd, priceUnit: p.priceUnit, name: pick(p, "name", locale), price: priceText(p),
    features: ((p.features as Record<string, string[]>)[locale] ?? (p.features as Record<string, string[]>).en) || [],
  }));
  return (
    <>
      <PageHead kick={t.heads.packages} title={t.packagesTitle} sub={t.packagesNote} tone="y">
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-1">
          {(["PRODUCTION", "DEV", "BOTH"] as Side[]).map((s) => (
            <Link key={s} href={`/packages?side=${s.toLowerCase()}`} className={`rounded-full px-4 py-2 text-sm font-bold transition ${s === side ? "bg-ink text-white" : "hover:bg-panel"}`}>
              {sideName(t, s)}
            </Link>
          ))}
        </div>
      </PageHead>
      <h2 className="sr-only">{sideName(t, side)}</h2>
      <div className="grid gap-5 md:grid-cols-3">{packages.map((p, i) => <PackageCard key={p.id} p={p} locale={locale} i={i} />)}</div>
      <PackageFit packages={fitList} x={t.fit} />
      <Offers />
      <Faq />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "OfferCatalog", name: `Shoshi · ${sideName(t, side)}`,
        itemListElement: packages.filter((p) => p.priceUsd != null).map((p) => ({ "@type": "Offer", name: pick(p, "name", locale), price: p.priceUsd, priceCurrency: "USD", ...(p.priceUnit === "month" ? { priceSpecification: { "@type": "UnitPriceSpecification", price: p.priceUsd, priceCurrency: "USD", unitText: "MONTH" } } : {}) })),
      }} />
    </>
  );
}
