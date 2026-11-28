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
        {/* Collage shapes in the brand colours, floating slowly behind the title */}
        <div className="pointer-events-none absolute inset-0 -z-0 hidden sm:block" aria-hidden data-parallax>
          <svg style={{ "--px": .32 } as React.CSSProperties} className="float-a absolute start-[2%] top-[14%] h-20 w-20 text-teal" viewBox="0 0 100 100"><circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" strokeWidth="13" /></svg>
          <svg style={{ "--px": .18 } as React.CSSProperties} className="float-b absolute end-[4%] top-[8%] h-16 w-16 text-orange" viewBox="0 0 100 100"><rect x="16" y="16" width="68" height="68" rx="14" fill="currentColor" /></svg>
          <svg style={{ "--px": .42 } as React.CSSProperties} className="float-b absolute bottom-[16%] start-[8%] h-14 w-14 text-yellow" viewBox="0 0 100 100"><path d="M50 10 L92 86 H8 Z" fill="currentColor" /></svg>
          <svg style={{ "--px": .26 } as React.CSSProperties} className="float-a absolute bottom-[22%] end-[9%] h-16 w-24 text-teal" viewBox="0 0 120 60"><path d="M6 40 L26 16 L46 40 L66 16 L86 40 L106 16" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <svg style={{ "--px": .5 } as React.CSSProperties} className="spin-slow absolute end-[22%] top-[2%] h-10 w-10 text-yellow" viewBox="0 0 100 100"><path d="M50 6 L58 42 L94 50 L58 58 L50 94 L42 58 L6 50 L42 42 Z" fill="currentColor" /></svg>
        </div>
        {/* A camera viewfinder around the hero: the production side of Shoshi */}
        <div className="pointer-events-none absolute inset-x-0 inset-y-3 md:inset-y-5" aria-hidden>
          <i className="vf-c tl" /><i className="vf-c tr" /><i className="vf-c bl" /><i className="vf-c br" />
          <span className="vf-label start-5"><b />REC</span>
          <span className="vf-label end-5" dir="ltr" data-timecode suppressHydrationWarning>00:00:00:00</span>
        </div>
        <div className="relative">
          <div className="h-anim h-down text-[clamp(22px,3vw,34px)] font-medium text-orange" style={{ "--dl": ".05s" } as React.CSSProperties}>{t.hero.kick}</div>
          <h1 className="text-[clamp(48px,9vw,112px)] font-black leading-[.95] tracking-tight text-teal" aria-label={t.hero.big}>
            {(locale === "en" ? [...t.hero.big] : t.hero.big.split(/(\s+)/)).map((ch, i) => (
              <span key={i} aria-hidden className={/\s/.test(ch) ? "" : "h-ch"} style={{ "--dl": `${0.18 + i * 0.05}s` } as React.CSSProperties}>{/\s/.test(ch) ? "\u00a0" : ch}</span>
            ))}
          </h1>
          <div className="h-anim relative mt-1 inline-block text-[clamp(26px,3.8vw,48px)] font-extrabold text-orange" style={{ "--dl": ".6s" } as React.CSSProperties}>
            <span className="h-mark absolute inset-x-[8%] top-[56%] -z-0 h-2.5 rounded-full bg-yellow" aria-hidden />
            <span className="relative">{t.hero.sub}</span>
          </div>
          <p className="h-anim mx-auto mt-5 max-w-xl text-ink-2 md:text-lg" style={{ "--dl": ".8s" } as React.CSSProperties}>{t.hero.p}</p>
          <div className="h-anim mt-7 flex flex-wrap justify-center gap-3" style={{ "--dl": ".95s" } as React.CSSProperties}>
            <Link className="btn-o shine px-6 py-3 text-base shadow-[5px_5px_0_var(--color-yellow)] hover:shadow-[7px_7px_0_var(--color-yellow)]" href="/packages">{t.hero.c1}</Link>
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

      <div className="marquee -mx-6 my-2 border-y-2 border-ink bg-ink py-3 text-white" aria-hidden>
        <div className="marquee-track">
          {[0, 1].map((n) => (
            <div key={n} className="flex shrink-0 items-center">
              {[...t.prod.items, ...t.dev.items].map(([a], i) => (
                <span key={a + n} className="flex items-center gap-5 px-5 text-lg font-extrabold uppercase tracking-wide whitespace-nowrap">
                  {a}<i className={`inline-block h-3 w-3 rotate-45 rounded-[3px] ${["bg-teal", "bg-orange", "bg-yellow"][i % 3]}`} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="grid gap-6 py-10 md:grid-cols-2">
        {([["prod", "border-teal", "bg-teal-d", "text-teal-d", "-rotate-[.6deg]", "/production"], ["dev", "border-orange", "bg-orange-d", "text-orange-d", "rotate-[.6deg]", "/dev"]] as const).map(
          ([k, border, bg, text, tilt, href]) => (
            <Link href={href} key={k} style={{ "--lift": k === "prod" ? "var(--color-teal)" : "var(--color-orange)", "--d": k === "prod" ? "0s" : ".12s" } as React.CSSProperties} className={`reveal lift relative block rounded-[28px_34px_26px_38px] border-[3px] ${border} bg-white p-7 ${tilt}`}>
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
      <section className="reveal my-6 overflow-hidden rounded-[34px_26px_38px_28px] bg-ink px-6 py-9 text-white md:px-10">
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
          <div className="marquee -mx-6 mt-8 border-t border-white/10 pt-6 md:-mx-10" aria-label={brandNames.join(", ")}>
            <div className="marquee-track" style={{ animationDuration: "40s" }}>
              {[0, 1].map((k) => (
                <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
                  {brandNames.map((b, i) => (
                    <span key={b + k} className="flex items-center gap-6 px-6 text-2xl font-black tracking-tight whitespace-nowrap text-white/80">
                      {b}<i className={`inline-block h-2.5 w-2.5 rounded-full ${["bg-teal", "bg-orange", "bg-yellow"][i % 3]}`} />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="py-10">
          <h2 className="sec-h reveal mb-6 text-[34px] font-black">{t.more.reviewsTitle}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.length < 3 && rating._avg.rating && (
              <div className="reveal pop flex flex-col justify-center rounded-3xl bg-yellow p-6 text-ink md:order-last">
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
        <h2 className="sec-h reveal mb-6 text-[34px] font-black">{t.how.title}</h2>
        <ol className="relative grid gap-5 md:grid-cols-4">
          <span aria-hidden className="steps-line reveal absolute inset-x-[4%] top-[42px] hidden h-1.5 rounded-full bg-[linear-gradient(90deg,var(--color-teal)_0_33%,var(--color-orange)_33%_66%,var(--color-yellow)_66%)] md:block" />
          {t.how.steps.map(([a, b], i) => (
            <li key={a} style={{ "--d": `${i * 0.1}s` } as React.CSSProperties} className="reveal pop group relative z-10 rounded-2xl border-2 border-dashed border-teal bg-white p-5 transition hover:border-solid hover:border-orange">
              <span className="inline-block text-4xl font-black text-yellow transition-transform group-hover:-rotate-6 group-hover:scale-110">{i + 1}</span>
              <h3 className="mt-1 font-extrabold">{a}</h3>
              <p className="mt-1 text-sm text-ink-2">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="py-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h2 className="sec-h reveal text-[34px] font-black">{t.packagesTitle}</h2>
          <Link className="btn-k btn-sm" href="/packages">{t.hero.c1}</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">{packages.map((p, i) => <PackageCard key={p.id} p={p} locale={locale} i={i} feature={i === 1} />)}</div>
      </section>
      <Offers />
    </>
  );
}
