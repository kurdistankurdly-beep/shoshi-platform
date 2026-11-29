import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { WorkTile } from "@/components/site/WorkTile";
import { PackageCard } from "@/components/site/PackageCard";
import { bookableDays, dayKey, dayStatus } from "@/lib/shoots";
import { shootLoad } from "@/lib/shoot-load";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { t, locale } = await getDict();
  const days = bookableDays(new Date(), 21);
  const [work, packages, reviews, load, brands, nProjects, nClients, nTeam, rating] = await Promise.all([
    db.portfolioItem.findMany({ where: { featured: true }, orderBy: { sortOrder: "asc" }, take: 4 }),
    db.package.findMany({ where: { active: true, popular: true }, orderBy: [{ side: "asc" }, { sortOrder: "asc" }] }),
    db.review.findMany({ where: { approved: true }, orderBy: [{ rating: "desc" }, { createdAt: "desc" }], take: 3 }),
    shootLoad(days[0], new Date(days[days.length - 1].getTime() + 864e5)),
    db.portfolioItem.findMany({ where: { client: { not: null } }, select: { client: true }, distinct: ["client"], orderBy: { sortOrder: "asc" } }),
    db.project.count({ where: { status: "DELIVERED" } }).then(async (n) => n + (await db.portfolioItem.count())),
    db.client.count(),
    db.user.count({ where: { showOnSite: true, active: true, role: { not: "CLIENT" } } }),
    db.review.aggregate({ where: { approved: true }, _avg: { rating: true }, _count: true }),
  ]);
  const brandNames = brands.map((b) => b.client!).filter((c) => !/^private$/i.test(c));
  // The first day a shoot can still be booked: a small nudge that the calendar is real.
  const nextFree = days.find((d) => ["free", "busy"].includes(dayStatus(d, load.load.get(dayKey(d)) ?? 0, load.capacity, load.away.get(dayKey(d)) ?? 0)));
  const tag = locale === "ku" ? "ckb-IQ" : locale === "ar" ? "ar-IQ" : "en-GB";
  return (
    <>
      <section className="relative py-12 text-center md:py-16">
        <div className="relative">
          <div className="h-anim h-down text-[clamp(22px,3vw,34px)] font-medium text-orange" style={{ "--dl": ".05s" } as React.CSSProperties}>{t.hero.kick}</div>
          <h1 className="text-[clamp(56px,9vw,112px)] font-black leading-[.95] tracking-tight text-teal" aria-label={t.hero.big}>
            {(locale === "en" ? [...t.hero.big] : t.hero.big.split(/(\s+)/)).map((ch, i) => (
              <span key={i} aria-hidden className={/\s/.test(ch) ? "" : "h-ch"} style={{ "--dl": `${0.18 + i * 0.05}s` } as React.CSSProperties}>{/\s/.test(ch) ? "\u00a0" : ch}</span>
            ))}
          </h1>
          <div className="h-anim relative mt-1 inline-block text-[clamp(26px,3.8vw,48px)] font-extrabold text-orange" style={{ "--dl": ".6s" } as React.CSSProperties}>
            <span className="h-mark absolute inset-x-[8%] top-[74%] -z-0 h-2.5 rounded-full bg-yellow" aria-hidden />
            <span className="relative">{t.hero.sub}</span>
          </div>
          <p className="h-anim mx-auto mt-5 max-w-xl text-ink-2 md:text-lg" style={{ "--dl": ".8s" } as React.CSSProperties}>{t.hero.p}</p>
          <div className="h-anim mx-auto mt-7 grid max-w-xs gap-3 sm:flex sm:max-w-none sm:justify-center" style={{ "--dl": ".95s" } as React.CSSProperties}>
            <Link className="btn-o px-6 py-3 text-base shadow-[5px_5px_0_var(--color-yellow)] hover:shadow-[7px_7px_0_var(--color-yellow)]" href="/packages">{t.hero.c1}</Link>
            <Link className="btn-k px-6 py-3 text-base" href="/register">{t.hero.c2}</Link>
          </div>
        </div>
        {nextFree && (
          <Link href={`/book?d=${dayKey(nextFree)}`} className="h-anim relative mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 text-sm font-semibold hover:border-teal" id="next-free" style={{ "--dl": "1.1s" } as React.CSSProperties}>
            <span className="relative flex h-2 w-2" aria-hidden><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-good opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-good" /></span>
            {t.hero.nextFree.replace("{d}", nextFree.toLocaleDateString(tag, { weekday: "long", day: "numeric", month: "long", numberingSystem: "latn" }))}
            <span className="whitespace-nowrap text-orange-d">{t.hero.nextFreeCta} {locale === "en" ? "→" : "←"}</span>
          </Link>
        )}
      </section>

      <section className="grid gap-6 py-10 md:grid-cols-2">
        {([["prod", "border-teal", "bg-teal-d", "text-teal-d", "", "/production"], ["dev", "border-orange", "bg-orange-d", "text-orange-d", "", "/dev"]] as const).map(
          ([k, border, bg, text, tilt, href]) => (
            <Link href={href} key={k} style={{ "--lift": k === "prod" ? "var(--color-teal)" : "var(--color-orange)", "--d": k === "prod" ? "0s" : ".12s" } as React.CSSProperties} className={`reveal lift relative block rounded-[28px] border-[3px] ${border} bg-white p-7 ${tilt}`}>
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
          <h2 className="sec-h reveal text-[34px] font-black">{t.latest}</h2>
          <Link className="btn-k btn-sm" href="/work">{t.allWork}</Link>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{work.map((w, i) => <WorkTile key={w.id} item={w} i={i} />)}</div>
      </section>

      {/* Numbers and the brands we made work for */}
      <section className="reveal my-6 overflow-hidden rounded-[28px] bg-ink px-6 py-9 text-white md:px-10">
        <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1.4fr]">
          <h2 className="text-[clamp(24px,3vw,34px)] font-black leading-tight">{t.heads.trust}</h2>
          <div className="grid grid-cols-3 gap-3">
            {([[nProjects, t.more.statProjects, "text-teal"], [nClients, t.more.statClients, "text-orange"], [nTeam, t.more.statTeam, "text-yellow"]] as const).map(([n, l, c]) => (
              <div key={l} className="rounded-2xl bg-white/5 p-4 text-center">
                <div className={`num text-4xl font-black ${c}`}><span data-count={n} suppressHydrationWarning>{n}</span>+</div>
                <div className="mt-1 text-xs font-semibold text-white/70">{l}</div>
              </div>
            ))}
          </div>
        </div>
        {brandNames.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 md:gap-x-8">
            {brandNames.map((b) => <span key={b} className="text-base font-black tracking-tight text-white/75 md:text-xl">{b}</span>)}
          </div>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="py-10">
          <h2 className="sec-h reveal mb-6 text-[34px] font-black">{t.more.reviewsTitle}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.length < 3 && rating._avg.rating && (
              <div className="reveal pop order-last flex flex-col justify-center rounded-3xl bg-yellow p-6 text-ink">
                <span className="text-sm font-extrabold uppercase tracking-wider">{t.heads.rating}</span>
                <span className="num mt-1 text-6xl font-black leading-none">{rating._avg.rating.toFixed(1)}</span>
                <span className="mt-2 text-xl tracking-widest" aria-hidden>★★★★★</span>
                <span className="mt-1 text-sm font-semibold">{t.heads.from.replace("{n}", String(rating._count))}</span>
                <Link href="/quote" className="btn-d btn-sm mt-4 self-start">{t.nav.quote}</Link>
              </div>
            )}
            {reviews.map((r, i) => (
              <figure key={r.id} style={{ "--d": `${i * 0.12}s` } as React.CSSProperties} className={`reveal lift rounded-3xl border-t-[6px] bg-white p-6 shadow-sm ${["border-teal", "border-orange", "border-yellow"][i % 3]}`}>
                <div className="text-lg tracking-widest text-yellow" aria-label={`${r.rating} / 5`}>{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></div>
                <blockquote className="relative mt-2 text-ink"><span aria-hidden className="pointer-events-none absolute -end-1 -top-9 text-7xl font-black leading-none text-line">”</span>“{r.text}”</blockquote>
                <figcaption className="mt-3 text-sm font-bold text-ink-2">{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="py-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h2 className="sec-h reveal text-[34px] font-black">{t.packagesTitle}</h2>
          <Link className="btn-k btn-sm" href="/packages">{t.hero.c1}</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">{packages.map((p, i) => <PackageCard key={p.id} p={p} locale={locale} i={i} feature={i === 1} />)}</div>
      </section>
    </>
  );
}
