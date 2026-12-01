"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A top menu link that stays underlined while you are on that page (or one of its sub-pages). */
export function SiteNavLink({ href, label, menu, i }: { href: string; label: string; menu?: boolean; i?: number }) {
  const path = usePathname();
  const on = path === href || path.startsWith(href + "/");
  if (menu) return <Link href={href} style={{ "--i": i } as React.CSSProperties} className={`menu-link rounded-xl px-3 py-2.5 transition-colors hover:bg-panel hover:text-orange ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}>{label}</Link>;
  return <Link href={href} className={`navlink hover:text-orange ${on ? "on text-orange" : ""}`} aria-current={on ? "page" : undefined}>{label}</Link>;
}
