"use client";
import { useActionState } from "react";
import { staffPassword } from "@/app/actions/admin";

type T = Record<"button" | "once" | "wa" | "msg", string>;

/** A team member forgot their password: the owner makes a new one and sends it by WhatsApp. */
export function StaffPassword({ id, phone, site, t }: { id: string; phone: string | null; site: string; t: T }) {
  const [state, action, pending] = useActionState(staffPassword, undefined);
  const [email, password] = state?.ok?.split("|") ?? [];
  if (password) {
    const msg = t.msg.replace("{site}", site).replace("{email}", email).replace("{password}", password);
    return (
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
        <b className="num rounded-md bg-yellow-l px-2 py-1" dir="ltr">{password}</b>
        <span className="text-ink-2">{t.once}</span>
        {phone && <a className="font-bold text-teal-d" target="_blank" href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`}>{t.wa}</a>}
      </div>
    );
  }
  return (
    <form action={action} className="mt-1">
      <input type="hidden" name="id" value={id} />
      {state?.error && <span className="me-2 text-xs text-bad">{state.error}</span>}
      <button className="text-xs font-bold text-orange-d hover:underline" disabled={pending}>{t.button}</button>
    </form>
  );
}
