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
    <section className="hero-out relative py-10 md:py-14" data-parallax style={{ "--px": ".1" } as React.CSSProperties}>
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
