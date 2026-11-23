"use client";
import { useActionState, useRef } from "react";
import { requestShoot } from "@/app/actions/portal";
import type { DayStatus } from "@/lib/shoots";

export type ShootDay = { value: string; wd: string; d: string; m?: string; status: DayStatus };
type T = Record<"day" | "free" | "busy" | "full" | "closed" | "time" | "hours" | "hoursUnit" | "location" | "locationPh" | "project" | "none" | "note" | "notePh" | "send" | "sending", string>;

const DOT: Record<DayStatus, string> = { free: "bg-good", busy: "bg-yellow", full: "bg-bad", closed: "bg-line" };

export function ShootForm({ t, days, week, lead, hours, projects }: { t: T; days: ShootDay[]; week: string[]; lead: number; hours: { value: string; label: string }[]; projects: { id: string; title: string }[] }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (s: Parameters<typeof requestShoot>[0], f: FormData) => {
    const r = await requestShoot(s, f);
    if (r?.ok) ref.current?.reset();
    return r;
  }, undefined);
  return (
    <form ref={ref} action={action} className="card">
      <fieldset>
        <legend className="label">{t.day}</legend>
        <div className="mb-2 flex flex-wrap gap-3 text-xs text-ink-2">
          {(["free", "busy", "full"] as const).map((s) => <span key={s} className="inline-flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full ${DOT[s]}`} />{t[s]}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {week.map((w) => <div key={w} className="truncate pb-1 text-center text-[10px] font-bold uppercase text-ink-2" title={w}>{w}</div>)}
          {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} />)}
          {days.map((d) => {
            const off = d.status === "full" || d.status === "closed";
            return (
              <label key={d.value} title={t[d.status]}
                className={`relative grid cursor-pointer place-items-center rounded-xl border-[1.5px] border-line bg-white px-1 py-2 text-center has-[:checked]:border-orange has-[:checked]:bg-orange-l has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal ${off ? "cursor-not-allowed opacity-40" : "hover:border-ink"}`}>
                <input type="radio" name="day" value={d.value} disabled={off} required className="sr-only" aria-label={`${d.wd} ${d.d} ${d.m ?? ""} · ${t[d.status]}`} />
                <span className="num text-lg font-black leading-tight">{d.d}</span>
                <span className="h-3 text-[10px] leading-3 text-ink-2">{d.m}</span>
                <i className={`mt-0.5 h-1.5 w-1.5 rounded-full ${DOT[d.status]}`} />
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="hour">{t.time}</label>
          <select id="hour" name="hour" className="input" defaultValue="10">{hours.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}</select>
        </div>
        <div>
          <label className="label" htmlFor="hours">{t.hours}</label>
          <select id="hours" name="hours" className="input" defaultValue="2">{[1, 2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n} {t.hoursUnit}</option>)}</select>
        </div>
      </div>
      <label className="label" htmlFor="location">{t.location}</label>
      <input id="location" name="location" className="input" placeholder={t.locationPh} required minLength={2} />
      {projects.length > 0 && (
        <>
          <label className="label" htmlFor="projectId">{t.project}</label>
          <select id="projectId" name="projectId" className="input"><option value="">{t.none}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        </>
      )}
      <label className="label" htmlFor="note">{t.note}</label>
      <textarea id="note" name="note" className="input min-h-24" placeholder={t.notePh} />
      {state?.error && <p className="mt-3 text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p className="mt-3 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{state.ok}</p>}
      <button className="btn-o mt-4" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}
