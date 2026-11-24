"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A top menu link that stays underlined while you are on that page (or one of its sub-pages). */
export function SiteNavLink({ href, label }: { href: string; label: string }) {
  const path = usePathname();
  const on = path === href || path.startsWith(href + "/");
  return <Link href={href} className={`navlink hover:text-orange ${on ? "on text-orange" : ""}`} aria-current={on ? "page" : undefined}>{label}</Link>;
}
