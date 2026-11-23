"use client";
import { useActionState } from "react";
import { sendContact } from "@/app/actions/public";

type M = Record<string, unknown> & Record<"cName" | "cPhone" | "cEmail" | "cMsg" | "cSide" | "cBoth" | "cSend" | "cThanks", string>;

export function ContactForm({ m, prod, dev }: { m: M; prod: string; dev: string }) {
  const [state, action, pending] = useActionState(sendContact, undefined);
  if (state?.ok) return <p className="rounded-2xl bg-good-l p-5 font-bold text-good">{m.cThanks}</p>;
  return (
    <form action={action} className="grid gap-3 rounded-[28px] border-2 border-ink bg-white p-6 shadow-[8px_8px_0_var(--color-teal)]">
      <div className="grid gap-3 md:grid-cols-2">
        <label><span className="label">{m.cName}</span><input className="input" name="name" required minLength={2} maxLength={80} /></label>
        <label><span className="label">{m.cPhone}</span><input className="input" name="phone" required minLength={6} maxLength={30} dir="ltr" inputMode="tel" /></label>
      </div>
      <label><span className="label">{m.cEmail}</span><input className="input" name="email" type="email" dir="ltr" /></label>
      <fieldset>
        <legend className="label">{m.cSide}</legend>
        <div className="flex flex-wrap gap-2">
          {[["PRODUCTION", prod], ["DEV", dev], ["BOTH", m.cBoth]].map(([v, l], i) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-line bg-white px-3.5 py-1.5 text-sm font-semibold has-[:checked]:border-orange has-[:checked]:bg-orange-l">
              <input type="radio" name="side" value={v} defaultChecked={i === 2} className="accent-orange" />{l}
            </label>
          ))}
        </div>
      </fieldset>
      <label><span className="label">{m.cMsg}</span><textarea className="input min-h-32" name="message" required minLength={5} maxLength={2000} /></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state?.error && <p className="text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o" disabled={pending}>{m.cSend}</button>
    </form>
  );
}
