"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** A round "+" button in the back office for the things people add most, one tap from any screen. */
export function QuickAdd({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="fixed bottom-20 end-4 z-40 flex flex-col items-end gap-2 print:hidden md:bottom-6 md:end-6" id="quick-add">
      {open && (
        <ul className="grid gap-1.5 rounded-2xl bg-ink p-2 shadow-xl" role="menu">
          {items.map((x) => (
            <li key={x.href} role="none">
              <Link role="menuitem" href={x.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-ink-3">{x.label}</Link>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={label} title={label}
        className={`grid h-14 w-14 place-items-center rounded-full bg-orange text-3xl font-light text-white shadow-lg transition ${open ? "rotate-45" : ""}`}>+</button>
    </div>
  );
}
