import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logout } from "@/app/actions/auth";
import { NavLink } from "./NavLink";
import { MobileTabs } from "./MobileTabs";
import { InstallButton } from "./InstallButton";
import { Icon } from "./Icon";

export type NavItem = { href: string; label: string; section?: string; icon?: string; short?: string };

export function Shell({
  nav, tabs, who, role, unread, home, children, dir = "ltr", search, profile,
}: {
  nav: NavItem[]; tabs: NavItem[]; who: string; role: string; unread: number; home: string; children: React.ReactNode; dir?: "ltr" | "rtl";
  search?: string; profile?: string;
}) {
  let lastSection: string | undefined;
  const row = "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#cfd6da] hover:bg-ink-3";
  const extras = (
    <>
      {profile && <Link href={profile} className={row}><Icon name="user" size={18} />My profile</Link>}
      <Link href="/" className={row}><Icon name="web" size={18} />Website</Link>
      <InstallButton className={`${row} w-full`} label="Install the app" icon />
      <form action={logout}><button className={`${row} w-full text-start`}><Icon name="logout" size={18} />Log out</button></form>
    </>
  );
  return (
    <div dir={dir} className="grid min-h-screen md:grid-cols-[240px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden bg-ink p-4 text-white md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto">
        <div className="mb-5 px-2"><Logo white h={38} href={home} /></div>
        <div className="mb-3 px-2 text-xs text-[#9aa6ad]"><strong className="block text-sm text-white">{who}</strong>{role}</div>
        {search && (
          <form action={search} className="mb-3">
            <label className="flex items-center gap-2 rounded-xl bg-ink-3 px-3 py-2 text-sm text-[#9aa6ad]">
              <Icon name="search" size={16} />
              <input name="q" placeholder="Search…" className="w-full bg-transparent text-white outline-none placeholder:text-[#7d8a92]" aria-label="Search" />
            </label>
          </form>
        )}
        {nav.map((n) => {
          const head = n.section && n.section !== lastSection ? n.section : null;
          lastSection = n.section ?? lastSection;
          return (
            <div key={n.href} className="contents">
              {head && <span className="mx-3 mb-1 mt-3 text-[11px] uppercase tracking-wider text-[#7d8a92]">{head}</span>}
              <NavLink href={n.href} label={n.label} icon={n.icon} />
            </div>
          );
        })}
        <div className="mt-auto flex flex-col pt-4">
          <Link href={`${home}/notifications`} className={row}>
            <Icon name="bell" size={18} />Notifications {unread > 0 && <span className="rounded-full bg-orange px-2 text-xs font-bold text-white">{unread}</span>}
          </Link>
          {extras}
        </div>
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-ink px-4 py-2.5 text-white md:hidden">
        <Logo white h={30} href={home} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#cfd6da]">{who}</span>
        {search && <Link href={search} className="rounded-full p-2 hover:bg-ink-3" aria-label="Search"><Icon name="search" /></Link>}
        <Link href={`${home}/notifications`} className="relative rounded-full p-2 hover:bg-ink-3" aria-label={`Notifications${unread ? `, ${unread} new` : ""}`}>
          <Icon name="bell" />
          {unread > 0 && <span className="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-orange px-1 text-center text-[11px] font-bold">{unread}</span>}
        </Link>
      </header>

      <main className="min-w-0 bg-panel px-4 pb-28 pt-5 md:px-8 md:py-6">{children}</main>
      <MobileTabs tabs={tabs} nav={nav} extra={extras} />
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[24px] font-black leading-tight md:text-[28px]">{title}</h1>
        {sub && <p className="mt-0.5 text-ink-2">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-ink-2">{children}</p>;
}
