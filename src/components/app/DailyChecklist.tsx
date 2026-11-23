"use client";
import { useEffect, useState } from "react";

/** Daily routine checklist for a role. Resets each day; kept on this device. */
export function DailyChecklist({ items, userId, allDone = "All done for today. Nice work.", progress = "{a} of {b} done" }: { items: string[]; userId: string; allDone?: string; progress?: string }) {
  const key = `shoshi-check-${userId}-${new Date().toISOString().slice(0, 10)}`;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { /* ignore */ } }, [key]);
  const toggle = (i: number) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
  };
  return (
    <div>
      {items.map((t, i) => (
        <label key={t} className="flex cursor-pointer items-center gap-2.5 border-b border-line py-2 text-sm">
          <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} className="h-4 w-4 accent-teal" />
          <span className={done.includes(i) ? "text-ink-2 line-through" : ""}>{t}</span>
        </label>
      ))}
      <p className="mt-2 text-xs text-ink-2">{done.length === items.length ? allDone : progress.replace("{a}", String(done.length)).replace("{b}", String(items.length))}</p>
    </div>
  );
}
