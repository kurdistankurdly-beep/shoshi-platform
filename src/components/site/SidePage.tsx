import Link from "next/link";
import type { Side } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { PackageCard } from "./PackageCard";
import { WorkTile } from "./WorkTile";
import { SideVisual } from "./SideVisual";
import { GradeSlider } from "./GradeSlider";

export async function SidePage({ side }: { side: Side }) {
  const { t, locale } = await getDict();
  const k = side === "PRODUCTION" ? "prod" : "dev";
  const [packages, work] = await Promise.all([
    db.package.findMany({ where: { active: true, side }, orderBy: { sortOrder: "asc" } }),
    db.portfolioItem.findMany({ where: { side }, orderBy: { sortOrder: "asc" }, take: 4 }),
  ]);
  const accent = side === "PRODUCTION" ? "text-teal" : "text-orange";
  const h = t.heads.side;
  const steps = side === "PRODUCTION" ? h.prodSteps : h.devSteps;
  const gets = side === "PRODUCTION" ? h.prodGets : h.devGets;
  const col = side === "PRODUCTION" ? "var(--color-teal)" : "var(--color-orange)";
  const border = side === "PRODUCTION" ? "border-teal" : "border-orange";
  return (
    <>
      <section className="py-10 md:py-14">
        <div className="grid items-center gap-10 md:grid-cols-[1.15fr_1fr]">
          <div>
            <span className={`h-anim h-down ${side === "PRODUCTION" ? "pill-t" : "pill-o"}`}>{t[k].tag}</span>
            <h1 className={`h-anim mt-3 text-[clamp(38px,5.2vw,66px)] font-black leading-[1.02] tracking-tight ${accent}`} style={{ "--dl": ".1s" } as React.CSSProperties}>{t[k].title}</h1>
            <span className="ph-bar mt-5 block h-1.5 w-24 rounded-full" aria-hidden />
            <p className="h-anim mt-5 max-w-lg text-lg text-ink-2" style={{ "--dl": ".2s" } as React.CSSProperties}>{side === "PRODUCTION" ? h.prodSub : h.devSub}</p>
            <div className="h-anim mt-7 flex flex-wrap gap-3" style={{ "--dl": ".3s" } as React.CSSProperties}><Link href="/quote" className="btn-o shine px-6 py-3 text-base shadow-[5px_5px_0_var(--color-yellow)]">{t.nav.quote}</Link><Link href="/register" className="btn-k px-6 py-3 text-base">{t.hero.c2}</Link></div>
          </div>
          <div className="h-anim min-w-0 md:rotate-[1.2deg]" style={{ "--dl": ".25s" } as React.CSSProperties}><SideVisual side={side === "PRODUCTION" ? "PRODUCTION" : "DEV"} /></div>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {t[k].items.map(([a, b], i) => (
            <div key={a} style={{ "--d": `${i * 0.1}s`, "--lift": side === "PRODUCTION" ? "var(--color-teal)" : "var(--color-orange)" } as React.CSSProperties} className={`reveal lift tilt3d group relative rounded-3xl border-[3px] ${border} bg-white p-6`}>
              <span className="inline-block text-4xl font-black text-yellow transition-transform group-hover:-rotate-6 group-hover:scale-110">0{i + 1}</span>
              <h2 className="mt-1 text-xl font-extrabold">{a}</h2>
              <p className="mt-1 text-sm text-ink-2">{b}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="py-8">
        <h2 className="sec-h reveal mb-8 text-3xl font-black">{h.how}</h2>
        <ol className="side-steps relative grid gap-6 md:grid-cols-4" style={{ "--c": col } as React.CSSProperties}>
          {steps.map(([a, b], i) => (
            <li key={a} className="reveal relative" style={{ "--d": `${i * 0.12}s` } as React.CSSProperties}>
              <span className="side-dot relative z-[1] grid h-14 w-14 place-items-center rounded-2xl border-[3px] border-ink bg-white text-xl font-black shadow-[4px_4px_0_var(--color-yellow)]">{i + 1}</span>
              <h3 className="mt-4 text-lg font-extrabold">{a}</h3>
              <p className="mt-1 text-sm text-ink-2">{b}</p>
            </li>
          ))}
        </ol>
      </section>
      {side === "PRODUCTION" && (
        <section className="py-8">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_1.5fr]">
            <div className="reveal">
              <span className="pill-t">{h.gradeKick}</span>
              <h2 className="mt-3 text-3xl font-black leading-tight md:text-4xl">{h.gradeTitle}</h2>
              <span className="ph-bar mt-4 block h-1.5 w-20 rounded-full" aria-hidden />
              <p className="mt-4 text-ink-2">{h.gradeSub}</p>
            </div>
            <div className="reveal min-w-0" style={{ "--d": ".1s" } as React.CSSProperties}><GradeSlider raw={h.raw} graded={h.graded} label={h.gradeSub} /></div>
          </div>
        </section>
      )}
      <section className="py-8">
        <div className="reveal grid gap-8 rounded-[32px] bg-ink p-7 text-white md:grid-cols-[1fr_1.6fr] md:p-10">
          <div>
            <h2 className="text-3xl font-black leading-tight">{h.get}</h2>
            <span className="ph-bar mt-4 block h-1.5 w-20 rounded-full" aria-hidden />
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {gets.map((g, i) => (
              <li key={g} className="reveal flex items-start gap-3 rounded-2xl bg-white/[.06] p-4 font-bold" style={{ "--d": `${i * 0.06}s` } as React.CSSProperties}>
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-sm text-ink" style={{ background: i % 3 === 0 ? "var(--color-teal)" : i % 3 === 1 ? "var(--color-orange)" : "var(--color-yellow)" }}>✓</span>{g}
              </li>
            ))}
          </ul>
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
