import { SHOW_WORK } from "@/lib/site-flags";
import { pageMeta } from "@/lib/og";
import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { WorkTile } from "@/components/site/WorkTile";
import { PageHead } from "@/components/site/PageHead";

export const dynamic = "force-dynamic";
export const metadata = { ...pageMeta("Our work", "Videos, brands, websites and apps Shoshi made for clients in Kurdistan and beyond."), ...(SHOW_WORK ? {} : { robots: { index: false } }) };
const CATS = ["reel", "brand", "event", "web", "app", "system", "hardware"];

export default async function Work({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { t } = await getDict();
  const c = (await searchParams).c;
  const [items, groups] = await Promise.all([
    db.portfolioItem.findMany({ where: c && CATS.includes(c) ? { category: c } : {}, orderBy: { sortOrder: "asc" } }),
    db.portfolioItem.groupBy({ by: ["category"], _count: { _all: true } }),
  ]);
  const count = Object.fromEntries(groups.map((g) => [g.category, g._count._all]));
  const total = groups.reduce((n, g) => n + g._count._all, 0);
  const chip = (on: boolean) => `work-chip rounded-full border-2 px-4 py-1.5 text-sm font-bold transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`;
  return (
    <>
      <PageHead kick={t.heads.work} title={t.workTitle} sub={t.heads.workSub} tone="t" />
      <div className="h-anim mb-8 flex flex-wrap gap-2" style={{ "--dl": ".35s" } as React.CSSProperties}>
        <Link href="/work" scroll={false} aria-current={!c ? "page" : undefined} className={chip(!c)}>{t.all} <span className="work-n">{total}</span></Link>
        {CATS.filter((k) => count[k] || c === k).map((k) => (
          <Link key={k} href={`/work?c=${k}`} scroll={false} aria-current={c === k ? "page" : undefined} className={chip(c === k)}>{t.workCats[k] ?? k} <span className="work-n">{count[k] ?? 0}</span></Link>
        ))}
      </div>
      <div key={c ?? "all"} className="work-grid grid grid-cols-2 gap-5 md:grid-cols-4">{items.map((w, i) => <div key={w.id} className="work-cell" style={{ "--wi": i } as React.CSSProperties}><WorkTile item={w} i={i} /></div>)}</div>
    </>
  );
}
