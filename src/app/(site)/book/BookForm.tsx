"use client";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { bookCall } from "@/app/actions/public";
import { callIcs } from "@/lib/booking";

export type BookDay = { day: string; open: string[]; closed: boolean; today: boolean; shoot: string; wd: string; num: string; mon: string; long: string };
type B = Record<string, unknown> & Record<"pickDay" | "pickTime" | "you" | "closed" | "full" | "today" | "left" | "name" | "phone" | "about" | "side" | "both" | "send" | "erbil" | "noTime" | "done" | "doneP" | "ics" | "wa" | "icsTitle" | "shootDay" | "shootFree" | "shootBusy" | "shootFull", string>;

const SHOOT_DOT: Record<string, string> = { free: "bg-good", busy: "bg-yellow", full: "bg-bad", closed: "bg-line" };

export function BookForm({ days, initial, b, prod, dev, wa }: { days: BookDay[]; initial: string; b: B; prod: string; dev: string; wa: string }) {
  const [state, action, pending] = useActionState(bookCall, undefined);
  const [day, setDay] = useState(initial);
  const [time, setTime] = useState("");
  const cur = useMemo(() => days.find((d) => d.day === day), [days, day]);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state?.ok) top.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [state?.ok]);

  if (state?.ok && cur) {
    const at = new Date(state.ok);
    const ics = isNaN(at.getTime()) ? "" : `data:text/calendar;charset=utf-8,${encodeURIComponent(callIcs(at, b.icsTitle, `${cur.long} ${time}`))}`;
    return (
      <div ref={top} className="book-done reveal in mx-auto max-w-xl rounded-[30px] border-2 border-ink bg-white p-8 text-center shadow-[10px_10px_0_var(--color-teal)]">
        <span className="book-tick mx-auto grid h-20 w-20 place-items-center rounded-full bg-good text-4xl font-black text-white" aria-hidden>✓</span>
        <h2 className="mt-5 text-3xl font-black">{b.done}</h2>
        <p className="mx-auto mt-2 max-w-sm text-ink-2">{b.doneP.replace("{d}", cur.long).replace("{t}", time)}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {ics && <a href={ics} download="shoshi-call.ics" className="btn-o px-5 py-2.5">{b.ics}</a>}
          <a href={`${wa}?text=${encodeURIComponent(`Hi Shoshi, I booked a call for ${cur.day} ${time}.`)}`} className="btn-k px-5 py-2.5">{b.wa}</a>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="grid grid-cols-1 gap-8 pb-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 grid-cols-1 content-start gap-6">
        <section>
          <h2 className="mb-3 text-lg font-black">{b.pickDay}</h2>
          <div className="book-days -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-3">
            {days.map((d, i) => {
              const off = d.closed || !d.open.length;
              return (
                <button key={d.day} type="button" disabled={off} onClick={() => { setDay(d.day); setTime(""); }} aria-pressed={d.day === day}
                  className={`book-day reveal snap-start ${d.day === day ? "on" : ""}`} style={{ "--d": `${i * 0.03}s` } as React.CSSProperties}>
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-70">{d.today ? b.today : d.wd}</span>
                  <b className="text-2xl font-black leading-none">{d.num}</b>
                  <span className="text-[11px] font-semibold opacity-70">{d.mon}</span>
                  <span className="mt-1 text-[10px] font-bold">{d.closed ? b.closed : off ? b.full : b.left.replace("{n}", String(d.open.length))}</span>
                  {!d.closed && <i className={`absolute end-2 top-2 h-2 w-2 rounded-full ${SHOOT_DOT[d.shoot]}`} title={`${b.shootDay}: ${d.shoot}`} />}
                </button>
              );
            })}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-ink-2">
            <span>{b.shootDay}:</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-good" />{b.shootFree}</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-yellow" />{b.shootBusy}</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-bad" />{b.shootFull}</span>
          </p>
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="text-lg font-black">{b.pickTime}</h2><span className="text-xs font-semibold text-ink-2">{b.erbil}</span></div>
          <div key={day} className="grid grid-cols-3 gap-2 sm:grid-cols-4" dir="ltr">
            {cur?.open.map((tm, i) => (
              <button key={tm} type="button" onClick={() => setTime(tm)} aria-pressed={tm === time} className={`book-time ${tm === time ? "on" : ""}`} style={{ "--i": i } as React.CSSProperties}>{tm}</button>
            ))}
          </div>
        </section>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[28px] border-2 border-ink bg-white p-6 shadow-[8px_8px_0_var(--color-orange)]">
          <h2 className="text-lg font-black">{b.you}</h2>
          <p className={`mt-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${time ? "bg-teal-l text-teal-d" : "bg-panel text-ink-2"}`}>{time && cur ? `${cur.long} · ${time}` : b.noTime}</p>
          <input type="hidden" name="day" value={day} />
          <input type="hidden" name="time" value={time} />
          <label><span className="label">{b.name}</span><input className="input" name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
          <label><span className="label">{b.phone}</span><input className="input" name="phone" required minLength={6} maxLength={30} dir="ltr" inputMode="tel" autoComplete="tel" /></label>
          <fieldset>
            <legend className="label">{b.side}</legend>
            <div className="flex flex-wrap gap-2">
              {[["PRODUCTION", prod], ["DEV", dev], ["BOTH", b.both]].map(([v, l], i) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-line bg-white px-3 py-1.5 text-sm font-semibold has-[:checked]:border-orange has-[:checked]:bg-orange-l">
                  <input type="radio" name="side" value={v} defaultChecked={i === 2} className="accent-orange" />{l}
                </label>
              ))}
            </div>
          </fieldset>
          <label><span className="label">{b.about}</span><textarea className="input min-h-20" name="about" maxLength={500} /></label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          {state?.error && <p className="mt-3 text-sm font-semibold text-bad" role="alert">{state.error}</p>}
          <button className="btn-o shine mt-4 w-full py-3 text-base" disabled={pending || !time}>{b.send}</button>
        </div>
      </div>
    </form>
  );
}
