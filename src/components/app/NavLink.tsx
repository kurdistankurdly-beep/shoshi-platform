"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

export function NavLink({ href, label, icon }: { href: string; label: string; icon?: string }) {
  const path = usePathname();
  const on = path === href || (href.split("/").length > 2 && path.startsWith(href + "/"));
  return (
    <Link href={href} className={`app-nav relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${on ? "on bg-ink-3 text-white" : "text-[#cfd6da] hover:bg-ink-3 hover:text-white"}`} aria-current={on ? "page" : undefined}>
      {icon ? <Icon name={icon} size={18} className={on ? "text-yellow" : "text-[#7d8a92]"} /> : <span className={`h-2 w-2 rounded-sm ${on ? "bg-yellow" : "bg-[#46505a]"}`} />}
      {label}
    </Link>
  );
}
