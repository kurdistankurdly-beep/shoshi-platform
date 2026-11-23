"use client";
import { FileInput } from "@/components/app/FileInput";
import { useActionState, useRef } from "react";
import { submitIdea } from "@/app/actions/portal";

export function IdeaForm() {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (s: Parameters<typeof submitIdea>[0], f: FormData) => {
    const r = await submitIdea(s, f);
    if (r?.ok) ref.current?.reset();
    return r;
  }, undefined);
  return (
    <form ref={ref} action={action} className="card">
      <div className="card-title">Send a new idea</div>
      <label className="label" htmlFor="title">Title</label>
      <input id="title" name="title" className="input" placeholder="Hot chocolate launch video" required />
      <label className="label" htmlFor="body">Tell us your idea</label>
      <textarea id="body" name="body" className="input min-h-28" placeholder="What do you want, where will you use it, any examples you like? Write in Kurdish, Arabic or English." required />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="side">Type</label>
          <select id="side" name="side" className="input"><option value="PRODUCTION">Production (video, montage, design)</option><option value="DEV">Dev (website, app, system, hardware)</option></select>
        </div>
        <div>
          <label className="label" htmlFor="budgetUsd">Budget in USD (optional)</label>
          <input id="budgetUsd" name="budgetUsd" type="number" min={0} className="input" />
        </div>
      </div>
      <label className="label" htmlFor="links">Links to examples (optional)</label>
      <input id="links" name="links" className="input" placeholder="Instagram or YouTube links" />
      <label className="label" htmlFor="files">Photos, voice notes or files (optional)</label>
      <FileInput id="files" name="files" multiple accept="image/*,audio/*,video/*,application/pdf" />
      {state?.error && <p className="mt-3 text-sm font-semibold text-bad">{state.error}</p>}
      {state?.ok && <p className="mt-3 rounded-lg bg-good-l p-2 text-sm font-semibold text-good">{state.ok}</p>}
      <button className="btn-o mt-4" disabled={pending}>{pending ? "Sending…" : "Send idea"}</button>
    </form>
  );
}
