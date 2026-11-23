"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/app/actions/auth";

type T = Record<"login" | "loginSub" | "email" | "password" | "loggingIn" | "newClient" | "createLink", string>;

export function LoginForm({ next, t }: { next?: string; t: T }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action}>
      <h1 className="text-2xl font-black">{t.login}</h1>
      <p className="mt-1 text-sm text-ink-2">{t.loginSub}</p>
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="label" htmlFor="email">{t.email}</label>
      <input className="input" id="email" name="email" type="email" autoComplete="email" dir="ltr" required />
      <label className="label" htmlFor="password">{t.password}</label>
      <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      {state?.error && <p className="mt-3 rounded-lg bg-bad-l px-3 py-2 text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o mt-5 w-full" disabled={pending}>{pending ? t.loggingIn : t.login}</button>
      <p className="mt-4 text-center text-sm text-ink-2">{t.newClient} <Link className="font-bold text-orange" href="/register">{t.createLink}</Link></p>
    </form>
  );
}
