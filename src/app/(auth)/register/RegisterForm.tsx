"use client";
import { useActionState } from "react";
import Link from "next/link";
import { register } from "@/app/actions/auth";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  const f = (id: string, label: string, type = "text", auto?: string) => (
    <>
      <label className="label" htmlFor={id}>{label}</label>
      <input className="input" id={id} name={id} type={type} autoComplete={auto} required />
    </>
  );
  return (
    <form action={action}>
      <h1 className="text-2xl font-black">Create a client account</h1>
      <p className="mt-1 text-sm text-ink-2">Send ideas, follow your projects and edit your photos and videos.</p>
      {f("name", "Your name", "text", "name")}
      {f("company", "Company or brand", "text", "organization")}
      {f("phone", "Phone or WhatsApp", "tel", "tel")}
      {f("email", "Email", "email", "email")}
      {f("password", "Password (8+ characters)", "password", "new-password")}
      {state?.error && <p className="mt-3 rounded-lg bg-bad-l px-3 py-2 text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o mt-5 w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      <p className="mt-4 text-center text-sm text-ink-2">Already have one? <Link className="font-bold text-orange" href="/login">Log in</Link></p>
    </form>
  );
}
