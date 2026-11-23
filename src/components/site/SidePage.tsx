import Link from "next/link";
import type { Side } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { PackageCard } from "./PackageCard";
import { WorkTile } from "./WorkTile";

export async function SidePage({ side }: { side: Side }) {
  const { t, locale } = await getDict();
  const k = side === "PRODUCTION" ? "prod" : "dev";
  const [packages, work] = await Promise.all([
    db.package.findMany({ where: { active: true, side }, orderBy: { sortOrder: "asc" } }),
    db.portfolioItem.findMany({ where: { side }, orderBy: { sortOrder: "asc" }, take: 4 }),
  ]);
  const accent = side === "PRODUCTION" ? "text-teal" : "text-orange";
  const border = side === "PRODUCTION" ? "border-teal" : "border-orange";
  return (
    <>
      <section className="py-10">
        <span className={`h-anim h-down ${side === "PRODUCTION" ? "pill-t" : "pill-o"}`}>{t[k].tag}</span>
        <h1 className={`h-anim mt-3 text-[clamp(40px,7vw,80px)] font-black leading-none ${accent}`} style={{ "--dl": ".1s" } as React.CSSProperties}>{t[k].title}</h1>
        <div className="mt-5 flex flex-wrap gap-3"><Link href="/quote" className="btn-o">{t.nav.quote}</Link><Link href="/register" className="btn-k">{t.hero.c2}</Link></div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {t[k].items.map(([a, b], i) => (
            <div key={a} style={{ "--d": `${i * 0.1}s`, "--lift": side === "PRODUCTION" ? "var(--color-teal)" : "var(--color-orange)" } as React.CSSProperties} className={`reveal lift rounded-3xl border-[3px] ${border} bg-white p-6`}>
              <span className="text-4xl font-black text-yellow">0{i + 1}</span>
              <h2 className="mt-1 text-xl font-extrabold">{a}</h2>
              <p className="mt-1 text-sm text-ink-2">{b}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="py-8">
        <h2 className="sec-h reveal mb-5 text-3xl font-black">{t.packagesTitle}</h2>
        <div className="grid gap-5 md:grid-cols-3">{packages.map((p, i) => <PackageCard key={p.id} p={p} locale={locale} i={i} />)}</div>
      </section>
      <section className="py-8">
        <div className="mb-5 flex items-end justify-between gap-4"><h2 className="sec-h reveal text-3xl font-black">{t.latest}</h2><Link href="/work" className="btn-k btn-sm">{t.allWork}</Link></div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{work.map((w, i) => <WorkTile key={w.id} item={w} i={i} />)}</div>
      </section>
    </>
  );
}
