import Link from "next/link";
import { db } from "@/lib/db";
import { getDict, pick } from "@/lib/i18n";

export async function Offers() {
  const { t, locale } = await getDict();
  const offers = await db.offer.findMany({ where: { active: true, OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }] }, orderBy: { createdAt: "asc" } });
  if (!offers.length) return null;
  return (
    <section className="py-10">
      <h2 className="sec-h reveal mb-6 text-[34px] font-black">{t.offers}</h2>
      <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
        {offers.map((o, i) => {
          const left = o.endsAt ? Math.ceil((o.endsAt.getTime() - Date.now()) / 864e5) : null;
          return (
            <div key={o.id} className={`rounded-3xl p-7 ${i % 2 ? "bg-yellow text-ink" : "bg-teal text-ink"}`}>
              <div className="flex gap-2">
                {o.badge && <span className="pill-o">{o.badge}</span>}
                {left != null && <span className="pill-y">{t.endsIn} {left} {t.days}</span>}
              </div>
              <h3 className="mt-3 text-2xl font-black">{pick(o, "title", locale)}</h3>
              <p className="mb-4 mt-1">{pick(o, "body", locale)}</p>
              <Link href="/quote" className="btn-k btn-sm">{t.nav.quote}</Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
