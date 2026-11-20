import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logout } from "@/app/actions/auth";
import { NavLink } from "./NavLink";

export type NavItem = { href: string; label: string; section?: string };

export function Shell({
  nav, who, role, unread, home, children, dir = "ltr",
}: { nav: NavItem[]; who: string; role: string; unread: number; home: string; children: React.ReactNode; dir?: "ltr" | "rtl" }) {
  let lastSection: string | undefined;
  return (
    <div dir={dir} className="grid min-h-screen md:grid-cols-[240px_1fr]">
      <aside className="flex items-center gap-1 overflow-x-auto whitespace-nowrap bg-ink p-3 text-white md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:overflow-y-auto md:whitespace-normal md:p-4">
        <div className="me-3 md:mb-5 md:me-0 md:px-2"><Logo white h={38} href={home} /></div>
        <div className="mb-3 hidden px-2 text-xs text-[#9aa6ad] md:block"><strong className="block text-sm text-white">{who}</strong>{role}</div>
        {nav.map((n) => {
          const head = n.section && n.section !== lastSection ? n.section : null;
          lastSection = n.section ?? lastSection;
          return (
            <div key={n.href} className="contents">
              {head && <span className="mx-3 mb-1 mt-3 hidden text-[11px] uppercase tracking-wider text-[#7d8a92] md:block">{head}</span>}
              <NavLink href={n.href} label={n.label} />
            </div>
          );
        })}
        <div className="ms-auto flex items-center gap-1 md:ms-0 md:mt-auto md:flex-col md:items-stretch md:pt-4">
          <Link href={`${home}/notifications`} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#cfd6da] hover:bg-ink-3">
            Notifications {unread > 0 && <span className="rounded-full bg-orange px-2 text-xs font-bold text-white">{unread}</span>}
          </Link>
          <Link href="/" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#cfd6da] hover:bg-ink-3">Website</Link>
          <form action={logout}><button className="w-full rounded-xl px-3 py-2 text-start text-sm font-semibold text-[#cfd6da] hover:bg-ink-3">Log out</button></form>
        </div>
      </aside>
      <main className="min-w-0 bg-panel px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-black leading-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-ink-2">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-ink-2">{children}</p>;
}
