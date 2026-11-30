import { SHOW_WORK } from "@/lib/site-flags";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { pageMeta } from "@/lib/og";
import { getDict } from "@/lib/i18n";
import { Art } from "@/components/Art";
import { WorkTile } from "@/components/site/WorkTile";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  return db.portfolioItem.findUnique({ where: { slug } });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const w = await load((await params).slug);
  if (!w) return { title: "Not found" };
  const title = `${w.title}${w.client ? ` for ${w.client}` : ""}`;
  return { ...pageMeta(title, w.summary ?? w.challenge ?? "A Shoshi case study."), ...(SHOW_WORK ? {} : { robots: { index: false } }) };
}

const RING: Record<string, string> = { teal: "border-teal", orange: "border-orange", yellow: "border-yellow" };

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = await load(slug);
  if (!w) notFound();
  const { t } = await getDict();
  const m = t.more;
  const more = await db.portfolioItem.findMany({ where: { side: w.side, id: { not: w.id } }, orderBy: { sortOrder: "asc" }, take: 4 });
  const results = (w.results ?? "").split("\n").map((r) => r.trim()).filter(Boolean);
  return (
    <article className="py-6">
      <Link href="/work" className="text-sm font-bold text-teal-d hover:underline">← {m.back}</Link>
      <div className="mt-6 grid items-center gap-10 md:grid-cols-[1fr_1.15fr]">
        <div>
          <span className={`h-anim h-down ${w.side === "DEV" ? "pill-t" : "pill-o"}`}>{w.side === "DEV" ? "SHOSHI DEV" : "SHOSHI PRODUCTION"} · {t.workCats[w.category] ?? w.category}</span>
          <h1 className="h-anim mt-3 text-[clamp(36px,5.4vw,60px)] font-black leading-[1.03] tracking-tight" style={{ "--dl": ".08s" } as React.CSSProperties}>{w.title}</h1>
          <span className="ph-bar mt-4 block h-1.5 w-24 rounded-full" aria-hidden />
          {w.summary && <p className="h-anim mt-4 text-lg text-ink-2" style={{ "--dl": ".2s" } as React.CSSProperties}>{w.summary}</p>}
          <dl className="h-anim mt-6 flex gap-3 text-sm" style={{ "--dl": ".3s" } as React.CSSProperties}>
            {w.client && <div className="rounded-2xl border-2 border-line bg-white px-4 py-2.5"><dt className="text-xs font-semibold text-ink-2">{m.client}</dt><dd className="font-extrabold">{w.client}</dd></div>}
            {w.year && <div className="rounded-2xl border-2 border-line bg-white px-4 py-2.5"><dt className="text-xs font-semibold text-ink-2">{m.year}</dt><dd className="num font-extrabold">{w.year}</dd></div>}
          </dl>
        </div>
        <div className={`h-anim group relative aspect-[4/3] overflow-hidden rounded-[28px] border-4 shadow-[10px_10px_0_var(--color-yellow)] ${RING[w.color] ?? "border-teal"}`} style={{ "--dl": ".15s" } as React.CSSProperties}>
          <Art kind={w.category} color={w.color} className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-105" />
          {w.side !== "DEV" && (
            <div className="pointer-events-none absolute inset-4" aria-hidden dir="ltr">
              <i className="vf-c tl !border-white" /><i className="vf-c tr !border-white" /><i className="vf-c bl !border-white" /><i className="vf-c br !border-white" />
              <span className="vf-label start-4 !text-white"><b />REC</span>
              <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-lg transition-transform duration-300 group-hover:scale-110"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
            </div>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <section className="mt-14" aria-labelledby="res-title">
          <h2 id="res-title" className="sec-h reveal mb-6 text-2xl font-black">{m.results}</h2>
          <div className={`grid gap-4 ${results.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {results.map((r, i) => {
              const words = r.split(" ");
              const at = words.findIndex((x) => /\d/.test(x));
              const num = at >= 0;
              const big = num ? words[at] : "";
              const rest = words.filter((_, k) => k !== at);
              return (
                <div key={r} style={{ "--d": `${i * 0.1}s`, "--lift": ["var(--color-teal)", "var(--color-orange)", "var(--color-yellow)"][i % 3] } as React.CSSProperties} className={`reveal pop lift rounded-3xl border-[3px] bg-white p-6 ${["border-teal", "border-orange", "border-yellow"][i % 3]}`}>
                  {num ? <><div className={`num text-5xl font-black ${["text-teal-d", "text-orange", "text-[#c99a0e]"][i % 3]}`}>{big}</div><div className="mt-1 font-bold text-ink-2">{rest.join(" ")}</div></> : <div className="text-xl font-extrabold">✓ {r}</div>}
                </div>
              );
            })}
          </div>
        </section>
      )}
      {(w.challenge || w.solution) && (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {w.challenge && <section className="reveal rounded-3xl border-2 border-line bg-white p-6"><span className="pill-o">01</span><h2 className="mt-3 text-xl font-black">{m.challenge}</h2><p className="mt-2 text-ink-2">{w.challenge}</p></section>}
          {w.solution && <section style={{ "--d": ".1s" } as React.CSSProperties} className="reveal rounded-3xl border-2 border-line bg-white p-6"><span className="pill-t">02</span><h2 className="mt-3 text-xl font-black">{m.solution}</h2><p className="mt-2 text-ink-2">{w.solution}</p></section>}
        </div>
      )}

      <div className="reveal mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-orange p-6 text-white shadow-[8px_8px_0_var(--color-yellow)] md:p-8">
        <b className="text-2xl font-black">{m.startSimilar}</b>
        <div className="flex gap-3"><Link href="/quote" className="btn bg-white px-6 py-3 text-ink hover:bg-yellow">{t.nav.quote}</Link><Link href="/contact" className="btn border-2 border-white px-6 py-3 text-white hover:bg-white hover:text-ink">{m.contactUs}</Link></div>
      </div>

      {more.length > 0 && (
        <>
          <h2 className="sec-h reveal mb-5 mt-12 text-2xl font-black">{m.moreWork}</h2>
          <div className={`grid grid-cols-2 gap-5 ${more.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4"}`}>{more.map((x, i) => <WorkTile key={x.id} item={x} i={i} />)}</div>
        </>
      )}
    </article>
  );
}
