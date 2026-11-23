import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { WorkTile } from "@/components/site/WorkTile";
import { PackageCard } from "@/components/site/PackageCard";
import { Offers } from "@/components/site/Offers";
import { bookableDays, dayKey, dayStatus } from "@/lib/shoots";
import { shootLoad } from "@/lib/shoot-load";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { t, locale } = await getDict();
  const days = bookableDays(new Date(), 21);
  const [work, packages, reviews, load] = await Promise.all([
    db.portfolioItem.findMany({ where: { featured: true }, orderBy: { sortOrder: "asc" }, take: 4 }),
    db.package.findMany({ where: { active: true, popular: true }, orderBy: [{ side: "asc" }, { sortOrder: "asc" }] }),
    db.review.findMany({ where: { approved: true }, orderBy: [{ rating: "desc" }, { createdAt: "desc" }], take: 3 }),
    shootLoad(days[0], new Date(days[days.length - 1].getTime() + 864e5)),
  ]);
  // The first day a shoot can still be booked: a small nudge that the calendar is real.
  const nextFree = days.find((d) => ["free", "busy"].includes(dayStatus(d, load.load.get(dayKey(d)) ?? 0, load.capacity, load.away.get(dayKey(d)) ?? 0)));
  const tag = locale === "ku" ? "ckb-IQ" : locale === "ar" ? "ar-IQ" : "en-GB";
  return (
    <>
      <section className="py-10 text-center">
        <div className="text-[clamp(22px,3vw,34px)] font-medium text-orange">{t.hero.kick}</div>
        <h1 className="text-[clamp(48px,9vw,104px)] font-black leading-[.95] tracking-tight text-teal">{t.hero.big}</h1>
        <div className="relative mt-1 inline-block text-[clamp(26px,3.8vw,46px)] font-extrabold text-orange">
          <span className="absolute inset-x-[8%] top-[56%] -z-0 h-2.5 bg-yellow" aria-hidden />
          <span className="relative">{t.hero.sub}</span>
        </div>
        <p className="mx-auto mt-5 max-w-xl text-ink-2">{t.hero.p}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link className="btn-o" href="/packages">{t.hero.c1}</Link>
          <Link className="btn-k" href="/register">{t.hero.c2}</Link>
        </div>
        {nextFree && (
          <Link href="/quote" className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 text-sm font-semibold hover:border-teal" id="next-free">
            <span className="h-2 w-2 rounded-full bg-good" aria-hidden />
            {t.hero.nextFree.replace("{d}", nextFree.toLocaleDateString(tag, { weekday: "long", day: "numeric", month: "long", numberingSystem: "latn" }))}
            <span className="text-orange-d">{t.hero.nextFreeCta} {locale === "en" ? "→" : "←"}</span>
          </Link>
        )}
      </section>

      <section className="grid gap-6 py-8 md:grid-cols-2">
        {([["prod", "border-teal", "bg-teal-d", "text-teal-d", "-rotate-[.6deg]", "/production"], ["dev", "border-orange", "bg-orange-d", "text-orange-d", "rotate-[.6deg]", "/dev"]] as const).map(
          ([k, border, bg, text, tilt, href]) => (
            <Link href={href} key={k} className={`relative block rounded-[28px_34px_26px_38px] border-[3px] ${border} bg-white p-7 transition hover:-translate-y-1 ${tilt}`}>
              <span className={`absolute -top-4 start-6 rounded-full ${bg} px-3.5 py-1.5 text-[13px] font-extrabold tracking-wider text-white`}>{t[k].tag}</span>
              <h2 className="mb-3 mt-2 text-[28px] font-black">{t[k].title}</h2>
              <ul className="grid gap-3">
                {t[k].items.map(([a, b], i) => (
                  <li key={a} className="flex gap-3">
                    <i className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-panel font-extrabold not-italic ${text}`}>0{i + 1}</i>
                    <span><b>{a}</b><small className="block text-[13px] text-ink-2">{b}</small></span>
                  </li>
                ))}
              </ul>
            </Link>
          ),
        )}
      </section>

      <section className="py-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[34px] font-black">{t.latest}</h2>
          <Link className="btn-k btn-sm" href="/work">{t.allWork}</Link>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{work.map((w, i) => <WorkTile key={w.id} item={w} i={i} />)}</div>
      </section>

      {reviews.length > 0 && (
        <section className="py-10">
          <h2 className="mb-6 text-[34px] font-black">{t.more.reviewsTitle}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.map((r, i) => (
              <figure key={r.id} className={`rounded-3xl border-t-[6px] bg-white p-6 shadow-sm ${["border-teal", "border-orange", "border-yellow"][i % 3]}`}>
                <div className="text-lg tracking-widest text-yellow" aria-label={`${r.rating} / 5`}>{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></div>
                <blockquote className="mt-2 text-ink">“{r.text}”</blockquote>
                <figcaption className="mt-3 text-sm font-bold text-ink-2">{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="py-10">
        <h2 className="mb-6 text-[34px] font-black">{t.how.title}</h2>
        <ol className="grid gap-5 md:grid-cols-4">
          {t.how.steps.map(([a, b], i) => (
            <li key={a} className="rounded-2xl border-2 border-dashed border-teal bg-white p-5">
              <span className="text-4xl font-black text-yellow">{i + 1}</span>
              <h3 className="mt-1 font-extrabold">{a}</h3>
              <p className="mt-1 text-sm text-ink-2">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="py-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[34px] font-black">{t.packagesTitle}</h2>
          <Link className="btn-k btn-sm" href="/packages">{t.hero.c1}</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">{packages.map((p) => <PackageCard key={p.id} p={p} locale={locale} />)}</div>
      </section>
      <Offers />
    </>
  );
}
