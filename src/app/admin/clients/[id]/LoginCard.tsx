"use client";
import { useActionState } from "react";
import { clientLogin } from "@/app/actions/admin";

/** Create or reset the client's portal login, then send the details by WhatsApp. */
export function LoginCard({ id, email, phone, hasLogin, site }: { id: string; email: string | null; phone: string | null; hasLogin: boolean; site: string }) {
  const [state, action, pending] = useActionState(clientLogin, undefined);
  const [loginEmail, password] = state?.ok?.split("|") ?? [];
  const msg = loginEmail
    ? `Hello! Your Shoshi client portal is ready.\nOpen: ${site}/login\nEmail: ${loginEmail}\nPassword: ${password}\nPlease change the password in "My profile" after you log in.`
    : "";
  return (
    <div className="card">
      <div className="card-title">Portal login {hasLogin || loginEmail ? <span className="pill-g">Active</span> : <span className="pill-k">No login</span>}</div>
      {loginEmail ? (
        <div className="space-y-2 text-sm">
          <p>New password for <b>{loginEmail}</b>:</p>
          <p className="num rounded-xl bg-yellow-l p-3 text-center text-lg font-black tracking-wide" dir="ltr">{password}</p>
          <p className="text-xs text-ink-2">It is shown only once. Send it now:</p>
          <div className="flex flex-wrap gap-2">
            {phone && <a className="btn-t btn-sm" target="_blank" href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`}>Send by WhatsApp</a>}
            <button type="button" className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(msg)}>Copy message</button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-2 text-sm">
          <input type="hidden" name="id" value={id} />
          {hasLogin ? (
            <p className="text-ink-2">Client forgot the password? Make a new one and send it by WhatsApp.</p>
          ) : (
            <>
              <p className="text-ink-2">Give this client their own portal to follow projects, approve work and pay.</p>
              <input name="email" type="email" defaultValue={email ?? ""} className="input" placeholder="Client email" aria-label="Client email" dir="ltr" required />
            </>
          )}
          {state?.error && <p className="font-semibold text-bad">{state.error}</p>}
          <button className="btn-o btn-sm" disabled={pending}>{hasLogin ? "Make a new password" : "Create login"}</button>
        </form>
      )}
    </div>
  );
}
