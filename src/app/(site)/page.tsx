import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { t, locale } = await getDict();
  const [reviews, brands, nProjects, nClients, nTeam, rating] = await Promise.all([
    db.review.findMany({ where: { approved: true }, orderBy: [{ rating: "desc" }, { createdAt: "desc" }], take: 3 }),
    db.portfolioItem.findMany({ where: { client: { not: null } }, select: { client: true }, distinct: ["client"], orderBy: { sortOrder: "asc" } }),
    db.project.count({ where: { status: "DELIVERED" } }).then(async (n) => n + (await db.portfolioItem.count())),
    db.client.count(),
    db.user.count({ where: { showOnSite: true, active: true, role: { not: "CLIENT" } } }),
    db.review.aggregate({ where: { approved: true }, _avg: { rating: true }, _count: true }),
  ]);
  const brandNames = brands.map((b) => b.client!).filter((c) => !/^private$/i.test(c));
  return (
    <>
      <section className="hero-out relative py-16 text-center md:py-24" data-parallax style={{ "--px": ".12" } as React.CSSProperties}>
        <div className="relative">
          <div className="h-anim h-down text-[clamp(22px,3vw,34px)] font-medium text-orange" style={{ "--dl": ".05s" } as React.CSSProperties}>{t.hero.kick}</div>
          <h1 className="text-[clamp(56px,9vw,112px)] font-black leading-[.95] tracking-tight text-teal" aria-label={t.hero.big}>
            {(locale === "en" ? [...t.hero.big] : t.hero.big.split(/(\s+)/)).map((ch, i) => (
              <span key={i} aria-hidden className={/\s/.test(ch) ? "" : "h-ch"} style={{ "--dl": `${0.18 + i * 0.05}s`, "--k": [0.04, 0.1, 0.06, 0.12, 0.05, 0.09][i % 6] } as React.CSSProperties}>{/\s/.test(ch) ? "\u00a0" : ch}</span>
            ))}
          </h1>
          <div className="h-anim relative mt-1 inline-block text-[clamp(26px,3.8vw,48px)] font-extrabold text-orange" style={{ "--dl": ".6s" } as React.CSSProperties}>
            <span className="h-mark absolute inset-x-[8%] top-[74%] -z-0 h-2.5 rounded-full bg-yellow" aria-hidden />
            <span className="relative">{t.hero.sub}</span>
          </div>
        </div>
      </section>

      <section className="grid gap-6 pb-10 pt-4 md:grid-cols-2">
        {([["prod", "border-teal", "bg-teal-d", "text-teal-d", "", "/production"], ["dev", "border-orange", "bg-orange-d", "text-orange-d", "", "/dev"]] as const).map(
          ([k, border, bg, text, tilt, href]) => (
            <Link href={href} key={k} style={{ "--lift": k === "prod" ? "var(--color-teal)" : "var(--color-orange)", "--d": k === "prod" ? "0s" : ".12s" } as React.CSSProperties} className={`reveal lift ${k === "prod" ? "from-s" : "from-e"} group relative block rounded-[28px] border-[3px] ${border} bg-white p-7 ${tilt}`}>
              <span aria-hidden className={`absolute end-6 top-6 grid h-10 w-10 place-items-center rounded-full border-2 border-line text-lg font-black transition duration-300 ease-out group-hover:border-transparent group-hover:text-white ${text} ${k === "prod" ? "group-hover:bg-teal" : "group-hover:bg-orange"}`}><span className="transition-transform duration-300 ease-out group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5">→</span></span>
              <span className={`absolute -top-4 start-6 rounded-full ${bg} px-3.5 py-1.5 text-[13px] font-extrabold tracking-wider text-white`}>{t[k].tag}</span>
              <h2 className="mb-3 mt-2 pe-12 text-[24px] font-black leading-tight sm:text-[28px]">{t[k].title}</h2>
              <ul className="stg grid gap-3">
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

      {/* How we work: four steps with a line that draws in as you scroll */}
      <section className="py-10">
        <h2 className="sec-h reveal mb-8 text-[34px] font-black">{t.heads.homeHow}</h2>
        <ol className="side-steps relative grid gap-6 md:grid-cols-4" style={{ "--c": "var(--color-orange)" } as React.CSSProperties}>
          {(t.heads.homeSteps as [string, string][]).map(([a, b], i) => (
            <li key={a} className="reveal relative" style={{ "--d": `${i * 0.12}s` } as React.CSSProperties}>
              <span className="side-dot relative z-[1] grid h-14 w-14 place-items-center rounded-2xl border-[3px] border-ink bg-white text-xl font-black shadow-[4px_4px_0_var(--color-yellow)]">{i + 1}</span>
              <h3 className="mt-4 text-lg font-extrabold">{a}</h3>
              <p className="mt-1 text-sm text-ink-2">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Numbers and the brands we made work for */}
      <section className="reveal band-zoom my-6 overflow-hidden rounded-[28px] bg-ink px-6 py-9 text-white md:px-10">
        <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1.4fr]">
          <h2 className="text-[clamp(24px,3vw,34px)] font-black leading-tight">{t.heads.trust}</h2>
          <div className="stg grid grid-cols-3 gap-3">
            {([[nProjects, t.more.statProjects, "text-teal"], [nClients, t.more.statClients, "text-orange"], [nTeam, t.more.statTeam, "text-yellow"]] as const).map(([n, l, c]) => (
              <div key={l} className="rounded-2xl bg-white/5 p-4 text-center">
                <div className={`num text-4xl font-black ${c}`}><span data-count={n} suppressHydrationWarning>{n}</span>+</div>
                <div className="mt-1 text-xs font-semibold text-white/70">{l}</div>
              </div>
            ))}
          </div>
        </div>
        {brandNames.length > 0 && (
          <div className="stg mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 md:gap-x-8">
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
                <blockquote dir="auto" className="relative mt-2 text-start text-ink"><span aria-hidden className="pointer-events-none absolute -end-1 -top-9 text-7xl font-black leading-none text-line">”</span>“{r.text}”</blockquote>
                <figcaption className="mt-3 text-sm font-bold text-ink-2">{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

    </>
  );
}
