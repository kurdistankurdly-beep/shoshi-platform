"use client";
import { useActionState, useMemo, useState } from "react";
import { requestQuote } from "@/app/actions/public";
import { QUOTE_EXTRAS, QUOTE_SERVICES, quoteMessage, quoteRange } from "@/lib/quote";

type T = Record<string, string>;
export type QuoteWords = { wa: string; errName: string; errPhone: string; sentTitle: string; sentWa: string; openWa: string; again: string; yours: string; estimate: string; msg: string; nameL: string; phoneL: string; units: Record<string, string> };
type Pick = { service: string; qty: number; extras: string[] };

const chip = (on: boolean) => `rounded-full border-2 px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 ${on ? "border-orange bg-orange-l text-orange-d" : "border-line bg-white hover:border-ink-2"}`;
const phoneOk = (p: string) => p.replace(/\D/g, "").length >= 7;

/**
 * Price calculator: pick a service, how many and extras, see a price range at once, then book a call
 * (saved as a lead in the office system) or send the same request on WhatsApp.
 * The static preview copy has no server, so a small script there does the same through WhatsApp;
 * it reads the data in #quote-data and the data-* hooks below.
 */
export function QuoteForm({ t, q, locale, wa }: { t: T; q: QuoteWords; locale: "en" | "ku" | "ar"; wa: string }) {
  const [pick, setPick] = useState<Pick>({ service: "reels", qty: 4, extras: [] });
  const [round, setRound] = useState(0);
  const r = useMemo(() => quoteRange(pick.service, pick.qty, pick.extras), [pick]);
  const waLink = (name = "", phone = "") => `https://wa.me/${wa}?text=${encodeURIComponent(quoteMessage(q, locale, pick.service, pick.qty, pick.extras, name, phone))}`;
  const data = { wa, q, services: QUOTE_SERVICES.map((s) => ({ key: s.key, unit: s.unit, label: s.label[locale] })), extras: QUOTE_EXTRAS.map((e) => ({ key: e.key, price: e.price, label: e.label[locale] })) };
  return (
    <div className="grid gap-7 rounded-[30px] border-2 border-ink bg-white p-7 shadow-[8px_8px_0_var(--color-teal)] md:grid-cols-[1.3fr_1fr]" id="quote">
      <script type="application/json" id="quote-data" data-keep dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <div>
        <span className="label">{t.quoteNeed}</span>
        <div className="flex flex-wrap gap-2">
          {QUOTE_SERVICES.map((s) => (
            <button type="button" key={s.key} data-svc={s.key} aria-pressed={pick.service === s.key} className={chip(pick.service === s.key)} onClick={() => setPick((p) => ({ ...p, service: s.key }))}>{s.label[locale]}</button>
          ))}
        </div>
        <label className="label" htmlFor="qty">{t.quoteSize}: <span className="num" id="qty-n">{pick.qty}</span> <span className="font-semibold text-ink-2" id="qty-u">{q.units[pick.service]}</span></label>
        <input id="qty" type="range" min={1} max={20} value={pick.qty} onChange={(e) => setPick((p) => ({ ...p, qty: +e.target.value }))} className="w-full accent-orange" />
        <span className="label">{t.quoteExtras}</span>
        <div className="flex flex-wrap gap-2">
          {QUOTE_EXTRAS.map((x) => {
            const on = pick.extras.includes(x.key);
            return (
              <button type="button" key={x.key} data-ext={x.key} aria-pressed={on} className={chip(on)} onClick={() => setPick((p) => ({ ...p, extras: on ? p.extras.filter((k) => k !== x.key) : [...p.extras, x.key] }))}>
                {x.label[locale]} <span className="num text-ink-2" dir="ltr">+${x.price}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col justify-center gap-3 rounded-3xl bg-ink p-6 text-white" id="q-side">
        <span className="text-sm text-[#9aa6ad]">{t.quoteRange}</span>
        <div className="num text-4xl font-black text-yellow" dir="ltr" id="q-range">${r.low.toLocaleString("en-US")} – ${r.high.toLocaleString("en-US")}</div>
        <span className="text-sm text-[#cfd6da]">{t.quoteNote}</span>
        <Send key={round} pick={pick} t={t} q={q} waLink={waLink} onAgain={() => setRound((n) => n + 1)} />
      </div>
    </div>
  );
}

function Send({ pick, t, q, waLink, onAgain }: { pick: Pick; t: T; q: QuoteWords; waLink: (n?: string, p?: string) => string; onAgain: () => void }) {
  const [state, action, pending] = useActionState(requestQuote, undefined);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState<{ name?: string; phone?: string }>({});
  if (state?.ok) {
    return (
      <div className="grid gap-3 rounded-2xl bg-white p-4 text-ink" role="status" id="q-done">
        <b className="flex items-center gap-2 text-good"><span className="grid h-6 w-6 place-items-center rounded-full bg-good text-sm text-white" aria-hidden>✓</span>{q.sentTitle}</b>
        <p className="text-sm">{t.quoteThanks}</p>
        <div className="flex flex-wrap gap-2">
          <a href={waLink(name, phone)} target="_blank" rel="noopener" className="btn-o btn-sm">{q.openWa}</a>
          <button type="button" className="btn-ghost btn-sm" onClick={onAgain}>{q.again}</button>
        </div>
      </div>
    );
  }
  return (
    <form
      action={action}
      noValidate
      className="grid gap-3"
      id="q-form"
      onSubmit={(e) => {
        const bad = { name: name.trim().length < 2 ? q.errName : undefined, phone: !phoneOk(phone) ? q.errPhone : undefined };
        setErr(bad);
        if (bad.name || bad.phone) e.preventDefault();
      }}
    >
      <input type="hidden" name="service" value={pick.service} />
      <input type="hidden" name="qty" value={pick.qty} />
      <input type="hidden" name="extras" value={pick.extras.join(",")} />
      <input className="input text-ink" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.quoteName} aria-label={t.quoteName} aria-invalid={!!err.name} autoComplete="name" />
      {err.name && <p className="-mt-1 text-sm text-yellow">{err.name}</p>}
      <input className="input text-ink" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t.quotePhone} aria-label={t.quotePhone} aria-invalid={!!err.phone} dir="ltr" type="tel" inputMode="tel" autoComplete="tel" />
      {err.phone && <p className="-mt-1 text-sm text-yellow">{err.phone}</p>}
      {state?.error && <p className="text-sm text-yellow">{state.error}</p>}
      <button className="btn-o" disabled={pending}>{pending ? "…" : t.quoteSend}</button>
      <a href={waLink(name, phone)} target="_blank" rel="noopener" className="text-center text-sm font-semibold text-[#cfd6da] underline-offset-4 hover:text-white hover:underline" id="q-wa">{q.wa}</a>
    </form>
  );
}
