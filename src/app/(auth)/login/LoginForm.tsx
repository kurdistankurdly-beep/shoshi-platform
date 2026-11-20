"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/app/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action}>
      <h1 className="text-2xl font-black">Log in</h1>
      <p className="mt-1 text-sm text-ink-2">Clients and Shoshi team use the same login.</p>
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="label" htmlFor="email">Email</label>
      <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      <label className="label" htmlFor="password">Password</label>
      <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      {state?.error && <p className="mt-3 rounded-lg bg-bad-l px-3 py-2 text-sm font-semibold text-bad">{state.error}</p>}
      <button className="btn-o mt-5 w-full" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <p className="mt-4 text-center text-sm text-ink-2">New client? <Link className="font-bold text-orange" href="/register">Create an account</Link></p>
    </form>
  );
}
