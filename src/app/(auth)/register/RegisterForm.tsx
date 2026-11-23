"use client";
import { useActionState } from "react";
import Link from "next/link";
import { register } from "@/app/actions/auth";

type T = Record<"regTitle" | "regSub" | "name" | "company" | "phone" | "email" | "pw8" | "creating" | "create" | "already" | "login", string>;

export function RegisterForm({ t }: { t: T }) {
  const [state, action, pending] = useActionState(register, undefined);
  const f = (id: string, label: string, type = "text", auto?: string) => (
    <>
      <label className="label" htmlFor={id}>{label}</label>
      <input className="input" id={id} name={id} type={type} autoComplete={auto} dir={type === "email" || type === "tel" ? "ltr" : undefined} required />
    </>
  );
  return (
    <form action={action}>
      <h1 className="text-2xl font-black">{t.regTitle}</h1>
      <p className="mt-1 text-sm text-ink-2">{t.regSub}</p>
      {f("name", t.name, "text", "name")}
      {f("company", t.company, "text", "organization")}
      {f("phone", t.phone, "tel", "tel")}
      {f("email", t.email, "email", "email")}
      {f("password", t.pw8, "password", "new-password")}
      {state?.error && <p className="mt-3 rounded-lg bg-bad-l px-3 py-2 text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o mt-5 w-full" disabled={pending}>{pending ? t.creating : t.create}</button>
      <p className="mt-4 text-center text-sm text-ink-2">{t.already} <Link className="font-bold text-orange" href="/login">{t.login}</Link></p>
    </form>
  );
}
