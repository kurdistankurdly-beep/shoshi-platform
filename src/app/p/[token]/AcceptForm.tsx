"use client";
import { useActionState } from "react";
import { acceptProposal } from "@/app/actions/proposals";

/** "Yes, let's start": the client types their name to accept the offer. */
export function AcceptForm({ token, t }: { token: string; t: Record<"title" | "name" | "accept" | "sending" | "thanks", string> }) {
  const [state, action, pending] = useActionState(acceptProposal, undefined);
  if (state?.ok) return <p role="status" className="rounded-2xl bg-good-l p-4 font-bold text-good">{t.thanks}</p>;
  return (
    <form action={action} className="rounded-2xl border-2 border-dashed border-teal p-4 print:hidden">
      <input type="hidden" name="token" value={token} />
      <div className="font-bold">{t.title}</div>
      <div className="mt-2 flex flex-wrap gap-2">
        <input name="name" required minLength={2} className="input min-w-0 flex-1" placeholder={t.name} aria-label={t.name} />
        <button className="btn-o" disabled={pending}>{pending ? t.sending : t.accept}</button>
      </div>
      {state?.error && <p role="alert" className="mt-2 text-sm font-semibold text-bad">{state.error}</p>}
    </form>
  );
}
