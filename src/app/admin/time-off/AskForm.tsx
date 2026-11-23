"use client";
import { useActionState, useRef, useEffect } from "react";
import { askTimeOff } from "@/app/actions/timeoff";
import { Submit } from "@/components/app/Submit";

type T = Record<"title" | "from" | "to" | "kind" | "note" | "notePh" | "send" | "hint", string>;

/** The form a team member uses to ask for days off. */
export function AskForm({ t, kinds, min }: { t: T; kinds: { value: string; label: string }[]; min: string }) {
  const [state, action] = useActionState(askTimeOff, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) form.current?.reset(); }, [state]);
  return (
    <form ref={form} action={action} className="card self-start">
      <div className="card-title">{t.title}</div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label mt-0" htmlFor="start">{t.from}</label><input id="start" name="start" type="date" min={min} className="input" required /></div>
        <div><label className="label mt-0" htmlFor="end">{t.to}</label><input id="end" name="end" type="date" min={min} className="input" /></div>
      </div>
      <p className="mt-1 text-xs text-ink-2">{t.hint}</p>
      <label className="label" htmlFor="kind">{t.kind}</label>
      <select id="kind" name="kind" className="input">{kinds.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
      <label className="label" htmlFor="note">{t.note}</label>
      <input id="note" name="note" className="input" placeholder={t.notePh} maxLength={300} />
      {state?.error && <p role="alert" className="mt-2 text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p role="status" className="mt-2 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{state.ok}</p>}
      <div className="mt-3"><Submit>{t.send}</Submit></div>
    </form>
  );
}
