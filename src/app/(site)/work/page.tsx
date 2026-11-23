import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { WorkTile } from "@/components/site/WorkTile";

export const dynamic = "force-dynamic";
export const metadata = { title: "Our work" };
const CATS = ["reel", "brand", "event", "web", "app", "system", "hardware"];

export default async function Work({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { t } = await getDict();
  const c = (await searchParams).c;
  const items = await db.portfolioItem.findMany({ where: c && CATS.includes(c) ? { category: c } : {}, orderBy: { sortOrder: "asc" } });
  return (
    <>
      <h1 className="h-anim py-8 text-4xl font-black md:text-5xl">{t.workTitle}</h1>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/work" className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold ${!c ? "border-orange bg-orange-l text-orange-d" : "border-line bg-white"}`}>{t.all}</Link>
        {CATS.map((k) => (
          <Link key={k} href={`/work?c=${k}`} className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold ${c === k ? "border-orange bg-orange-l text-orange-d" : "border-line bg-white"}`}>{t.workCats[k] ?? k}</Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{items.map((w, i) => <WorkTile key={w.id} item={w} i={i} />)}</div>
    </>
  );
}
