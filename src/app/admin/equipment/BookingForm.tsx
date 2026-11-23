"use client";
import { useActionState } from "react";
import { bookEquipment } from "@/app/actions/admin";

type Opt = { id: string; name: string };

const EN = { title: "Book gear for a shoot", from: "From", to: "To", forWho: "For who", forName: "For {name}", shoot: "Shoot", linkShoot: "Link to a shoot (optional)", note: "Note (where, what for)", checking: "Checking…", book: "Book" };

export function BookingForm({ items, staff, shoots, me, text: x = EN }: { items: (Opt & { category: string })[]; staff: Opt[]; shoots: (Opt & { start: string })[]; me: string; text?: typeof EN }) {
  const [state, action, pending] = useActionState(bookEquipment, undefined);
  const cats = [...new Set(items.map((i) => i.category))];
  return (
    <form action={action} className="card self-start" key={state?.ok}>
      <div className="card-title">{x.title}</div>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-semibold text-ink-2">{x.from}<input name="start" type="datetime-local" className="input mt-1" required /></label>
        <label className="text-xs font-semibold text-ink-2">{x.to}<input name="end" type="datetime-local" className="input mt-1" required /></label>
      </div>
      <select name="userId" defaultValue={me} className="input mt-2" aria-label={x.forWho}>{staff.map((s) => <option key={s.id} value={s.id}>{x.forName.replace("{name}", s.name)}</option>)}</select>
      {shoots.length > 0 && (
        <select name="taskId" defaultValue="" className="input mt-2" aria-label={x.shoot}>
          <option value="">{x.linkShoot}</option>
          {shoots.map((t) => <option key={t.id} value={t.id}>{t.start} · {t.name}</option>)}
        </select>
      )}
      <input name="note" className="input mt-2" placeholder={x.note} aria-label={x.note} />
      <div className="mt-3 max-h-56 space-y-2 overflow-y-auto rounded-xl border border-line p-2">
        {cats.map((c) => (
          <fieldset key={c}>
            <legend className="text-[11px] font-bold uppercase tracking-wide text-ink-2">{c}</legend>
            {items.filter((i) => i.category === c).map((i) => (
              <label key={i.id} className="flex items-center gap-2 py-0.5 text-sm"><input type="checkbox" name="equipmentId" value={i.id} className="accent-orange" />{i.name}</label>
            ))}
          </fieldset>
        ))}
      </div>
      {state?.error && <p className="mt-2 rounded-lg bg-bad-l p-2 text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p className="mt-2 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{state.ok}</p>}
      <button className="btn-o btn-sm mt-3" disabled={pending}>{pending ? x.checking : x.book}</button>
    </form>
  );
}
