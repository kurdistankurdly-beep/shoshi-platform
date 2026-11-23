import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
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
  return { title, description: w.summary ?? w.challenge ?? undefined, openGraph: { title, description: w.summary ?? undefined } };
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
      <div className="mt-4 grid items-center gap-8 md:grid-cols-[1fr_1.1fr]">
        <div>
          <span className={`pill ${w.side === "DEV" ? "pill-t" : "pill-o"}`}>{w.side === "DEV" ? "SHOSHI DEV" : "SHOSHI PRODUCTION"} · {t.workCats[w.category] ?? w.category}</span>
          <h1 className="mt-3 text-4xl font-black leading-tight md:text-5xl">{w.title}</h1>
          {w.summary && <p className="mt-3 text-lg text-ink-2">{w.summary}</p>}
          <dl className="mt-5 flex gap-8 text-sm">
            {w.client && <div><dt className="text-ink-2">{m.client}</dt><dd className="font-bold">{w.client}</dd></div>}
            {w.year && <div><dt className="text-ink-2">{m.year}</dt><dd className="num font-bold">{w.year}</dd></div>}
          </dl>
        </div>
        <div className={`relative aspect-[4/3] overflow-hidden rounded-[34px_26px_40px_28px] border-4 ${RING[w.color] ?? "border-teal"}`}>
          <Art kind={w.category} color={w.color} className="absolute inset-0 h-full w-full" />
        </div>
      </div>

      {(w.challenge || w.solution || results.length > 0) && (
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {w.challenge && <section className="card"><h2 className="card-title text-orange">{m.challenge}</h2><p className="text-ink-2">{w.challenge}</p></section>}
          {w.solution && <section className="card"><h2 className="card-title text-teal-d">{m.solution}</h2><p className="text-ink-2">{w.solution}</p></section>}
          {results.length > 0 && (
            <section className="card bg-ink text-white">
              <h2 className="card-title text-yellow">{m.results}</h2>
              <ul className="space-y-2">{results.map((r) => <li key={r} className="flex gap-2 font-semibold"><span className="text-yellow">✓</span>{r}</li>)}</ul>
            </section>
          )}
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl border-[3px] border-dashed border-orange bg-white p-6">
        <b className="text-xl">{m.startSimilar}</b>
        <div className="flex gap-3"><Link href="/quote" className="btn-o">{t.nav.quote}</Link><Link href="/contact" className="btn-k">{m.contactUs}</Link></div>
      </div>

      {more.length > 0 && (
        <>
          <h2 className="sec-h reveal mb-5 mt-12 text-2xl font-black">{m.moreWork}</h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{more.map((x, i) => <WorkTile key={x.id} item={x} i={i} />)}</div>
        </>
      )}
    </article>
  );
}
