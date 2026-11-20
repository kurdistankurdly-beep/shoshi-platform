"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, label }: { href: string; label: string }) {
  const path = usePathname();
  const on = path === href || (href.split("/").length > 2 && path.startsWith(href + "/"));
  return (
    <Link href={href} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold ${on ? "bg-ink-3 text-white" : "text-[#cfd6da] hover:bg-ink-3"}`}>
      <span className={`h-2 w-2 rounded-sm ${on ? "bg-yellow" : "bg-[#46505a]"}`} />
      {label}
    </Link>
  );
}
