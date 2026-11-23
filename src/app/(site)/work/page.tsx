import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { WorkTile } from "@/components/site/WorkTile";
import { PageHead } from "@/components/site/PageHead";

export const dynamic = "force-dynamic";
export const metadata = { title: "Our work" };
const CATS = ["reel", "brand", "event", "web", "app", "system", "hardware"];

export default async function Work({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { t } = await getDict();
  const c = (await searchParams).c;
  const items = await db.portfolioItem.findMany({ where: c && CATS.includes(c) ? { category: c } : {}, orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageHead kick={t.heads.work} title={t.workTitle} sub={t.heads.workSub} tone="t" />
      <div className="h-anim mb-8 flex flex-wrap gap-2" style={{ "--dl": ".35s" } as React.CSSProperties}>
        <Link href="/work" className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold transition ${!c ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{t.all}</Link>
        {CATS.map((k) => (
          <Link key={k} href={`/work?c=${k}`} className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold transition ${c === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{t.workCats[k] ?? k}</Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{items.map((w, i) => <WorkTile key={w.id} item={w} i={i} />)}</div>
    </>
  );
}
