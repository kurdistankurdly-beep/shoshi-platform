"use client";
import { useActionState, useMemo, useState } from "react";
import { requestQuote } from "@/app/actions/public";
import { QUOTE_EXTRAS, QUOTE_SERVICES, quoteRange } from "@/lib/quote";

type T = Record<string, string>;
export function QuoteForm({ t, locale }: { t: T; locale: "en" | "ku" | "ar" }) {
  const [service, setService] = useState<string>("reels");
  const [qty, setQty] = useState(4);
  const [extras, setExtras] = useState<string[]>([]);
  const r = useMemo(() => quoteRange(service, qty, extras), [service, qty, extras]);
  const [state, action, pending] = useActionState(requestQuote, undefined);
  const chip = (on: boolean) => `rounded-full border-2 px-3.5 py-1.5 text-[13px] font-semibold ${on ? "border-orange bg-orange-l text-orange-d" : "border-line bg-white"}`;
  return (
    <form action={action} className="grid gap-7 rounded-3xl border-[3px] border-dashed border-teal bg-white p-7 md:grid-cols-[1.3fr_1fr]">
      <div>
        <h1 className="text-3xl font-black">{t.quoteTitle}</h1>
        <span className="label">{t.quoteNeed}</span>
        <div className="flex flex-wrap gap-2">
          {QUOTE_SERVICES.map((s) => (
            <button type="button" key={s.key} className={chip(service === s.key)} onClick={() => setService(s.key)}>{s.label[locale]}</button>
          ))}
        </div>
        <label className="label" htmlFor="qty">{t.quoteSize}: <span className="num">{qty}</span></label>
        <input id="qty" type="range" min={1} max={20} value={qty} onChange={(e) => setQty(+e.target.value)} className="w-full accent-orange" />
        <span className="label">{t.quoteExtras}</span>
        <div className="flex flex-wrap gap-2">
          {QUOTE_EXTRAS.map((x) => (
            <button type="button" key={x.key} className={chip(extras.includes(x.key))} onClick={() => setExtras((e) => (e.includes(x.key) ? e.filter((k) => k !== x.key) : [...e, x.key]))}>
              {x.label[locale]}
            </button>
          ))}
        </div>
        <input type="hidden" name="service" value={service} />
        <input type="hidden" name="qty" value={qty} />
        <input type="hidden" name="extras" value={extras.join(",")} />
      </div>
      <div className="flex flex-col justify-center gap-3 rounded-3xl bg-ink p-6 text-white">
        <span className="text-sm text-[#9aa6ad]">{t.quoteRange}</span>
        <div className="num text-4xl font-black text-yellow" dir="ltr">${r.low.toLocaleString()} – ${r.high.toLocaleString()}</div>
        <span className="text-sm text-[#cfd6da]">{t.quoteNote}</span>
        {state?.ok ? (
          <p className="rounded-xl bg-good-l p-3 text-sm font-bold text-good">{t.quoteThanks}</p>
        ) : (
          <>
            <input className="input text-ink" name="name" placeholder={t.quoteName} aria-label={t.quoteName} required />
            <input className="input text-ink" name="phone" placeholder={t.quotePhone} aria-label={t.quotePhone} required dir="ltr" />
            {state?.error && <p className="text-sm text-yellow">{state.error}</p>}
            <button className="btn-o" disabled={pending}>{t.quoteSend}</button>
          </>
        )}
      </div>
    </form>
  );
}
