/**
 * The top of every inner page, so they all feel like one site: a small coloured tag, a big title that
 * rises in, the three brand colours drawn under it, a short line, and a few brand shapes floating at the
 * side. Anything passed as children (tabs, numbers, a picture) sits next to the title.
 */
const TONE = { t: "pill-t", o: "pill-o", y: "pill-y" } as const;

export function PageHead({ kick, title, sub, tone = "o", accent = "text-ink", children }: {
  kick: string; title: string; sub?: string; tone?: keyof typeof TONE; accent?: string; children?: React.ReactNode;
}) {
  return (
    <section className="relative py-10 md:py-14">
      <div className="pointer-events-none absolute inset-y-0 end-0 hidden w-1/3 md:block" aria-hidden data-parallax>
        <svg style={{ "--px": 0.25 } as React.CSSProperties} className="float-a absolute end-[6%] top-[10%] h-14 w-14 text-teal opacity-80" viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
        <svg style={{ "--px": 0.4 } as React.CSSProperties} className="float-b absolute end-[1%] top-[42%] h-10 w-10 text-orange opacity-80" viewBox="0 0 100 100"><rect x="18" y="18" width="64" height="64" rx="12" fill="currentColor" /></svg>
        <svg style={{ "--px": 0.15 } as React.CSSProperties} className="spin-slow absolute end-[34%] top-[4%] h-8 w-8 text-yellow" viewBox="0 0 100 100"><path d="M50 8 L58 42 L92 50 L58 58 L50 92 L42 58 L8 50 L42 42 Z" fill="currentColor" /></svg>
      </div>
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <span className={`h-anim h-down ${TONE[tone]}`}>{kick}</span>
          <h1 className={`h-anim mt-3 text-[clamp(38px,6vw,66px)] font-black leading-[1.03] tracking-tight ${accent}`} style={{ "--dl": ".08s" } as React.CSSProperties}>{title}</h1>
          <span className="ph-bar mt-4 block h-1.5 w-24 rounded-full" aria-hidden />
          {sub && <p className="h-anim mt-4 max-w-xl text-lg text-ink-2" style={{ "--dl": ".22s" } as React.CSSProperties}>{sub}</p>}
        </div>
        {children && <div className="h-anim relative" style={{ "--dl": ".3s" } as React.CSSProperties}>{children}</div>}
      </div>
    </section>
  );
}
