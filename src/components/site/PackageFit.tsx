"use client";
import { useState } from "react";
import Link from "next/link";
import { fitPackage, type FitBudget, type FitHow, type FitNeed, type FitPackage } from "@/lib/package-fit";

export type FitText = {
  title: string; sub: string; need: string; how: string; budget: string; show: string;
  needs: Record<FitNeed, string>; hows: Record<FitHow, string>; budgets: Record<FitBudget, string>;
  result: string; over: string; ask: string; choose: string; again: string;
};
type Pkg = FitPackage & { name: string; price: string; features: string[] };

/** Three quick questions, then the package that fits best. Works without sending anything to the server. */
export function PackageFit({ packages, x }: { packages: Pkg[]; x: FitText }) {
  const [need, setNeed] = useState<FitNeed | null>(null);
  const [how, setHow] = useState<FitHow | null>(null);
  const [budget, setBudget] = useState<FitBudget | null>(null);
  const [shown, setShown] = useState(false);
  const fit = shown && need && how && budget ? fitPackage(packages, need, how, budget) : null;
  const pk = fit ? packages.find((p) => p.slug === fit.slug) : null;

  const group = <T extends string>(name: string, legend: string, opts: Record<T, string>, val: T | null, set: (v: T) => void) => (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-extrabold">{legend}</legend>
      <div className="flex flex-wrap content-start items-start gap-2">
        {(Object.keys(opts) as T[]).map((k) => (
          <label key={k} className={`cursor-pointer rounded-full border-2 px-4 py-2 text-sm font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal ${val === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-teal"}`}>
            <input type="radio" name={name} value={k} checked={val === k} onChange={() => { set(k); setShown(false); }} className="sr-only" />
            {opts[k]}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section id="fit" className="reveal my-10 rounded-3xl border-2 border-ink bg-panel p-6 md:p-8">
      <h2 className="text-2xl font-black">{x.title}</h2>
      <p className="mt-1 text-ink-2">{x.sub}</p>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {group("need", x.need, x.needs, need, setNeed)}
        {group("how", x.how, x.hows, how, setHow)}
        {group("budget", x.budget, x.budgets, budget, setBudget)}
      </div>
      <button type="button" className="btn-o btn-sm mt-5" disabled={!need || !how || !budget} onClick={() => setShown(true)}>{x.show}</button>
      <div aria-live="polite">
        {pk && (
          <div className="mt-5 rounded-2xl border-[3px] border-orange bg-white p-5" data-fit={pk.slug}>
            <p className="text-xs font-bold uppercase tracking-wide text-orange">{x.result}</p>
            <h3 className="mt-1 text-xl font-extrabold">{pk.name} <span className="num text-ink-2">· {pk.price}</span></h3>
            <ul className="mt-2 grid list-disc gap-1 ps-5 text-sm text-ink-2">{pk.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {fit?.overBudget && <p className="mt-3 text-sm font-semibold">{x.over} <Link href="/quote" className="text-teal-d underline">{x.ask}</Link></p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/register?package=${pk.slug}`} className="btn-o btn-sm">{x.choose.replace("{name}", pk.name)}</Link>
              <button type="button" className="btn-ghost btn-sm" onClick={() => { setNeed(null); setHow(null); setBudget(null); setShown(false); }}>{x.again}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
