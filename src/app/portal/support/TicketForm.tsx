"use client";
import { useActionState } from "react";
import { openTicket } from "@/app/actions/support";

type T = Record<"new" | "what" | "whatPh" | "body" | "bodyPh" | "project" | "none" | "priority" | "send" | "sending", string> & { prio: Record<"LOW" | "NORMAL" | "HIGH" | "URGENT", string> };

export function TicketForm({ t, projects }: { t: T; projects: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(openTicket, undefined);
  return (
    <form action={action} className="card">
      <div className="card-title">{t.new}</div>
      <label className="label" htmlFor="title">{t.what}</label>
      <input id="title" name="title" className="input" placeholder={t.whatPh} required minLength={3} maxLength={140} />
      <label className="label" htmlFor="body">{t.body}</label>
      <textarea id="body" name="body" className="input min-h-28" placeholder={t.bodyPh} required minLength={5} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="projectId">{t.project}</label>
          <select id="projectId" name="projectId" className="input"><option value="">{t.none}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        </div>
        <div>
          <label className="label" htmlFor="priority">{t.priority}</label>
          <select id="priority" name="priority" className="input" defaultValue="NORMAL">{(["LOW", "NORMAL", "HIGH", "URGENT"] as const).map((k) => <option key={k} value={k}>{t.prio[k]}</option>)}</select>
        </div>
      </div>
      {state?.error && <p className="mt-3 text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o mt-4" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}
