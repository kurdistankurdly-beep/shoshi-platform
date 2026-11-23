"use client";
import { useActionState } from "react";
import { clientLogin } from "@/app/actions/admin";

/** Create or reset the client's portal login, then send the details by WhatsApp. */
const EN = {
  title: "Portal login", active: "Active", none: "No login", newFor: "New password for {email}:", once: "It is shown only once. Send it now:", wa: "Send by WhatsApp", copy: "Copy message",
  forgot: "Client forgot the password? Make a new one and send it by WhatsApp.", give: "Give this client their own portal to follow projects, approve work and pay.",
  emailPh: "Client email", reset: "Make a new password", create: "Create login",
  msg: 'Hello! Your Shoshi client portal is ready.\nOpen: {site}/login\nEmail: {email}\nPassword: {password}\nPlease change the password in "My profile" after you log in.',
};
export type LoginText = typeof EN;

export function LoginCard({ id, email, phone, hasLogin, site, text: x = EN }: { id: string; email: string | null; phone: string | null; hasLogin: boolean; site: string; text?: LoginText }) {
  const [state, action, pending] = useActionState(clientLogin, undefined);
  const [loginEmail, password] = state?.ok?.split("|") ?? [];
  const msg = loginEmail ? x.msg.replace("{site}", site).replace("{email}", loginEmail).replace("{password}", password) : "";
  const [before, after] = x.newFor.split("{email}");
  return (
    <div className="card">
      <div className="card-title">{x.title} {hasLogin || loginEmail ? <span className="pill-g">{x.active}</span> : <span className="pill-k">{x.none}</span>}</div>
      {loginEmail ? (
        <div className="space-y-2 text-sm">
          <p>{before}<b dir="ltr">{loginEmail}</b>{after}</p>
          <p className="num rounded-xl bg-yellow-l p-3 text-center text-lg font-black tracking-wide" dir="ltr">{password}</p>
          <p className="text-xs text-ink-2">{x.once}</p>
          <div className="flex flex-wrap gap-2">
            {phone && <a className="btn-t btn-sm" target="_blank" href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`}>{x.wa}</a>}
            <button type="button" className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(msg)}>{x.copy}</button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-2 text-sm">
          <input type="hidden" name="id" value={id} />
          {hasLogin ? (
            <p className="text-ink-2">{x.forgot}</p>
          ) : (
            <>
              <p className="text-ink-2">{x.give}</p>
              <input name="email" type="email" defaultValue={email ?? ""} className="input" placeholder={x.emailPh} aria-label={x.emailPh} dir="ltr" required />
            </>
          )}
          {state?.error && <p className="font-semibold text-bad">{state.error}</p>}
          <button className="btn-o btn-sm" disabled={pending}>{hasLogin ? x.reset : x.create}</button>
        </form>
      )}
    </div>
  );
}
