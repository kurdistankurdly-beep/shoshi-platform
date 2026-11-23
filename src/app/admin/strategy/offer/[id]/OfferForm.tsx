"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { createProposal } from "@/app/actions/proposals";
import { Submit } from "@/components/app/Submit";
import { OFFER_ROWS } from "@/lib/proposals";

type T = Record<"title" | "client" | "what" | "qty" | "price" | "days" | "note" | "notePh" | "make" | "made" | "total" | "more", string>;

/** Lines of a price offer, with a live total. */
export function OfferForm({ leadId, clientName, t, suggestions }: { leadId: string; clientName: string; t: T; suggestions: string[] }) {
  const [state, action] = useActionState(createProposal, undefined);
  const [rows, setRows] = useState(3);
  const [vals, setVals] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) { form.current?.reset(); setVals({}); setRows(3); } }, [state]);
  const total = Array.from({ length: OFFER_ROWS }, (_, i) => (Number(vals[`qty_${i}`] || 1) || 1) * (Number(vals[`price_${i}`]) || 0)).reduce((a, b) => a + b, 0);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setVals((v) => ({ ...v, [k]: e.target.value }));
  return (
    <form ref={form} action={action} className="card">
      <div className="card-title">{t.title}</div>
      <input type="hidden" name="leadId" value={leadId} />
      <label className="label mt-0" htmlFor="clientName">{t.client}</label>
      <input id="clientName" name="clientName" className="input" defaultValue={clientName} />
      <datalist id="offer-items">{suggestions.map((x) => <option key={x} value={x} />)}</datalist>
      <div className="mt-3 grid grid-cols-[1fr_4.5rem_6.5rem] gap-2 text-xs font-bold uppercase tracking-wide text-ink-2"><span>{t.what}</span><span>{t.qty}</span><span>{t.price}</span></div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="mt-1.5 grid grid-cols-[1fr_4.5rem_6.5rem] gap-2">
          <input name={`text_${i}`} list="offer-items" className="input" aria-label={`${t.what} ${i + 1}`} />
          <input name={`qty_${i}`} type="number" min="1" defaultValue="1" onChange={set(`qty_${i}`)} className="input" aria-label={`${t.qty} ${i + 1}`} />
          <input name={`price_${i}`} type="number" min="0" onChange={set(`price_${i}`)} className="input" placeholder="USD" aria-label={`${t.price} ${i + 1}`} />
        </div>
      ))}
      {rows < OFFER_ROWS && <button type="button" onClick={() => setRows(rows + 1)} className="mt-2 text-sm font-bold text-teal-d">+ {t.more}</button>}
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-sm">{t.days} <input name="days" type="number" min="1" max="90" defaultValue="14" className="input mt-1 w-24" /></label>
        <div className="ms-auto text-end"><div className="text-xs font-bold uppercase text-ink-2">{t.total}</div><b className="num text-2xl" dir="ltr">${total.toLocaleString("en-US")}</b></div>
      </div>
      <label className="label" htmlFor="note">{t.note}</label>
      <textarea id="note" name="note" className="input min-h-20" placeholder={t.notePh} />
      {state?.error && <p role="alert" className="mt-2 text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p role="status" className="mt-2 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{t.made.replace("{n}", state.ok)}</p>}
      <div className="mt-3"><Submit>{t.make}</Submit></div>
    </form>
  );
}
