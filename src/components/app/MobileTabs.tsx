"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import type { NavItem } from "./Shell";

const isOn = (path: string, href: string) => path === href || (href.split("/").length > 2 && path.startsWith(href + "/"));

/** Phone layout: bottom tab bar with the main screens, and "More" for the rest. */
export function MobileTabs({ tabs, nav, extra, more = "More" }: { tabs: NavItem[]; nav: NavItem[]; extra: React.ReactNode; more?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const moreOn = !tabs.some((t) => isOn(path, t.href));
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-3xl bg-ink p-4 pb-24 text-white" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink-3" />
            <div className="grid grid-cols-3 gap-2">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-xs font-semibold ${isOn(path, n.href) ? "bg-ink-3 text-yellow" : "text-[#cfd6da]"}`}>
                  <Icon name={n.icon ?? "more"} size={22} />
                  {n.label}
                </Link>
              ))}
            </div>
            <div className="mt-4 border-t border-ink-3 pt-3">{extra}</div>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 print:hidden border-t border-ink-3 bg-ink pb-[env(safe-area-inset-bottom)] text-[11px] font-semibold text-[#9aa6ad] md:hidden" aria-label="Main">
        {tabs.map((t) => {
          const on = isOn(path, t.href);
          return (
            <Link key={t.href} href={t.href} className={`app-tab relative flex flex-col items-center gap-1 py-2.5 transition ${on ? "on text-yellow" : ""}`} aria-current={on ? "page" : undefined}>
              <Icon name={t.icon ?? "more"} size={22} />
              <span className="max-w-full truncate px-1">{t.short ?? t.label}</span>
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen((o) => !o)} className={`flex flex-col items-center gap-1 py-2.5 ${open || moreOn ? "text-yellow" : ""}`} aria-expanded={open}>
          <Icon name="more" size={22} />
          <span>{more}</span>
        </button>
      </nav>
    </>
  );
}
