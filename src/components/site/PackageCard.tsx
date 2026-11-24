import Link from "next/link";
import type { Package } from "@prisma/client";
import { pick, sideName, type Locale, DICTS } from "@/lib/i18n";

export function PackageCard({ p, locale, i = 0, feature }: { p: Package; locale: Locale; i?: number; feature?: boolean }) {
  const t = DICTS[locale];
  const hot = feature ?? p.popular;
  const feats = ((p.features as Record<string, string[]>)[locale] ?? (p.features as Record<string, string[]>).en) || [];
  const tag = p.side === "PRODUCTION" ? "pill-t" : p.side === "DEV" ? "pill-o" : "pill-y";
  const unit = p.priceUnit === "month" ? t.perMonth : p.priceUnit === "event" ? t.perEvent : p.priceUnit === "once" ? t.once : "";
  return (
    <div style={{ "--d": `${(i % 3) * 0.1}s`, "--lift": hot ? "var(--color-orange)" : "var(--color-teal)" } as React.CSSProperties} className={`reveal lift tilt3d relative flex flex-col gap-3 rounded-3xl bg-white p-6 ${hot ? "border-[3px] border-orange shadow-[8px_8px_0_var(--color-yellow)]" : "border-2 border-line"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={tag}>{sideName(t, p.side)}</span>
        {hot && <span className="pill-o">{t.popular}</span>}
      </div>
      <h3 className="text-xl font-extrabold">{pick(p, "name", locale)}</h3>
      <div className="num text-3xl font-black">
        {p.priceUsd == null ? t.askQuote : <>{p.priceUnit === "from" && <small className="text-sm font-semibold text-ink-2">{t.from} </small>}${p.priceUsd.toLocaleString()}</>}
        {p.priceUsd != null && <small className="text-sm font-semibold text-ink-2"> {unit}</small>}
      </div>
      <ul className="grid list-disc gap-1 ps-5 text-sm text-ink-2">{feats.map((f) => <li key={f}>{f}</li>)}</ul>
      <Link href={`/register?package=${p.slug}`} className={`${hot ? "btn-o shine" : "btn-k"} btn-sm mt-auto self-start`}>{t.choose} {pick(p, "name", locale)}</Link>
    </div>
  );
}
