"use client";
import { useEffect, useState } from "react";

/** The client's "get ready" list for a confirmed shoot. Ticks are kept on this phone only. */
export function ShootPrep({ id, t }: { id: string; t: { title: string; items: string[]; done: string; allDone: string } }) {
  const key = `shoot-prep:${id}`;
  const [ticked, setTicked] = useState<number[]>([]);
  useEffect(() => {
    try { setTicked(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { /* ignore a broken value */ }
  }, [key]);
  const toggle = (i: number) => {
    const next = ticked.includes(i) ? ticked.filter((x) => x !== i) : [...ticked, i];
    setTicked(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode */ }
  };
  const all = ticked.length >= t.items.length;
  return (
    <details className="mt-3 rounded-xl bg-panel p-3" open>
      <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-bold">
        {t.title}
        <span className={all ? "pill-g" : "pill-y"}>{all ? t.allDone : t.done.replace("{a}", String(ticked.length)).replace("{b}", String(t.items.length))}</span>
      </summary>
      <ul className="mt-2 grid gap-1.5">
        {t.items.map((item, i) => (
          <li key={i}>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-teal" checked={ticked.includes(i)} onChange={() => toggle(i)} />
              <span className={ticked.includes(i) ? "text-ink-2 line-through" : ""}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}
