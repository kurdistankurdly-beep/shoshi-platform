"use client";
import { useActionState } from "react";
import { changePassword, updateProfile } from "@/app/actions/account";

type U = { name: string; email: string; phone: string | null; jobTitle: string | null; bio: string | null };

function Msg({ s }: { s: { error?: string; ok?: string } | undefined }) {
  if (!s) return null;
  return <p className={`text-sm font-semibold ${s.error ? "text-bad" : "text-good"}`}>{s.error ?? s.ok}</p>;
}

export function ProfileForms({ user, staff }: { user: U; staff: boolean }) {
  const [ps, pAction, pPending] = useActionState(updateProfile, undefined);
  const [ws, wAction, wPending] = useActionState(changePassword, undefined);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form action={pAction} className="card grid gap-3 self-start">
        <div className="card-title">My details</div>
        <label><span className="label">Name</span><input name="name" defaultValue={user.name} className="input" required /></label>
        <label><span className="label">Email (used to log in)</span><input value={user.email} className="input bg-panel" readOnly dir="ltr" /></label>
        <label><span className="label">Phone or WhatsApp</span><input name="phone" defaultValue={user.phone ?? ""} className="input" dir="ltr" inputMode="tel" /></label>
        {staff && (
          <>
            <label><span className="label">Job title on the website</span><input name="jobTitle" defaultValue={user.jobTitle ?? ""} className="input" maxLength={60} /></label>
            <label><span className="label">Short bio on the website</span><textarea name="bio" defaultValue={user.bio ?? ""} className="input min-h-20" maxLength={300} /></label>
          </>
        )}
        <Msg s={ps} />
        <button className="btn-d btn-sm justify-self-start" disabled={pPending}>Save</button>
      </form>
      <form action={wAction} className="card grid gap-3 self-start" key={ws?.ok ? "done" : "form"}>
        <div className="card-title">Change password</div>
        <label><span className="label">Current password</span><input name="current" type="password" className="input" autoComplete="current-password" required /></label>
        <label><span className="label">New password (8+ characters)</span><input name="next" type="password" className="input" autoComplete="new-password" minLength={8} required /></label>
        <label><span className="label">New password again</span><input name="again" type="password" className="input" autoComplete="new-password" minLength={8} required /></label>
        <Msg s={ws} />
        <button className="btn-o btn-sm justify-self-start" disabled={wPending}>Change password</button>
      </form>
    </div>
  );
}
