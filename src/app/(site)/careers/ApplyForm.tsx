"use client";
import { useActionState } from "react";
import { applyJob } from "@/app/actions/hiring";

type J = Record<"role" | "any" | "name" | "phone" | "email" | "link" | "linkPh" | "about" | "send" | "thanks", string>;

export function ApplyForm({ j, roles, picked }: { j: J; roles: { id: string; title: string }[]; picked: string }) {
  const [state, action, pending] = useActionState(applyJob, undefined);
  if (state?.ok) return <p className="rounded-2xl bg-good-l p-5 font-bold text-good" role="status">{j.thanks}</p>;
  return (
    <form action={action} className="card grid gap-3">
      <label><span className="label">{j.role}</span>
        <select className="input" name="openingId" defaultValue={roles.some((r) => r.id === picked) ? picked : ""} key={picked}>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          <option value="">{j.any}</option>
        </select>
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        <label><span className="label">{j.name}</span><input className="input" name="name" required minLength={2} maxLength={80} /></label>
        <label><span className="label">{j.phone}</span><input className="input" name="phone" required minLength={6} maxLength={30} dir="ltr" inputMode="tel" /></label>
      </div>
      <label><span className="label">{j.email}</span><input className="input" name="email" type="email" dir="ltr" /></label>
      <label><span className="label">{j.link}</span><input className="input" name="link" type="url" dir="ltr" placeholder={j.linkPh} /></label>
      <label><span className="label">{j.about}</span><textarea className="input min-h-32" name="about" required minLength={10} maxLength={2000} /></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state?.error && <p className="text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o" disabled={pending}>{j.send}</button>
    </form>
  );
}
