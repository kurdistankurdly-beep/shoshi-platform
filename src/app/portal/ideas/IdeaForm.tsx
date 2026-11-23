"use client";
import { FileInput } from "@/components/app/FileInput";
import { useActionState, useRef } from "react";
import { submitIdea } from "@/app/actions/portal";

type T = Record<"title" | "name" | "namePh" | "body" | "bodyPh" | "type" | "prod" | "dev" | "budget" | "links" | "linksPh" | "files" | "send" | "sending", string>;

export function IdeaForm({ t }: { t: T }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (s: Parameters<typeof submitIdea>[0], f: FormData) => {
    const r = await submitIdea(s, f);
    if (r?.ok) ref.current?.reset();
    return r;
  }, undefined);
  return (
    <form ref={ref} action={action} className="card">
      <div className="card-title">{t.title}</div>
      <label className="label" htmlFor="title">{t.name}</label>
      <input id="title" name="title" className="input" placeholder={t.namePh} required />
      <label className="label" htmlFor="body">{t.body}</label>
      <textarea id="body" name="body" className="input min-h-28" placeholder={t.bodyPh} required />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="side">{t.type}</label>
          <select id="side" name="side" className="input"><option value="PRODUCTION">{t.prod}</option><option value="DEV">{t.dev}</option></select>
        </div>
        <div>
          <label className="label" htmlFor="budgetUsd">{t.budget}</label>
          <input id="budgetUsd" name="budgetUsd" type="number" min={0} className="input" />
        </div>
      </div>
      <label className="label" htmlFor="links">{t.links}</label>
      <input id="links" name="links" className="input" placeholder={t.linksPh} dir="ltr" />
      <label className="label" htmlFor="files">{t.files}</label>
      <FileInput id="files" name="files" multiple accept="image/*,audio/*,video/*,application/pdf" />
      {state?.error && <p className="mt-3 text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p className="mt-3 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{state.ok}</p>}
      <button className="btn-o mt-4" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}
