"use client";
import { useActionState } from "react";
import { saveDayReport } from "@/app/actions/dayreport";
import { Submit } from "./Submit";

type T = Record<"title" | "done" | "blockers" | "blockersPh" | "tomorrow" | "send" | "update" | "sent", string>;

/** The end-of-day check-in card on each team member's home. */
export function DayReportForm({ t, init, saved }: { t: T; init: { done: string; blockers: string; tomorrow: string }; saved: boolean }) {
  const [state, action] = useActionState(saveDayReport, undefined);
  const done = saved || !!state?.ok;
  return (
    <form action={action} className="card grid gap-2" id="day-report">
      <div className="card-title">{t.title} {done && <span className="pill-g">{t.sent}</span>}</div>
      <label><span className="label">{t.done}</span><textarea name="done" className="input min-h-24 text-sm" defaultValue={init.done} required maxLength={1500} dir="auto" /></label>
      <label><span className="label">{t.blockers}</span><textarea name="blockers" className="input min-h-14 text-sm" defaultValue={init.blockers} placeholder={t.blockersPh} maxLength={600} dir="auto" /></label>
      <label><span className="label">{t.tomorrow}</span><textarea name="tomorrow" className="input min-h-14 text-sm" defaultValue={init.tomorrow} maxLength={600} dir="auto" /></label>
      {state?.error && <p className="text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p className="text-sm font-semibold text-good" role="status">{state.ok}</p>}
      <Submit className="btn-o btn-sm justify-self-start">{done ? t.update : t.send}</Submit>
    </form>
  );
}
