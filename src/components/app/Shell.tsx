import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logout } from "@/app/actions/auth";
import { NavLink } from "./NavLink";
import { MobileTabs } from "./MobileTabs";
import { InstallButton } from "./InstallButton";
import { Icon } from "./Icon";
import { LangSwitch } from "@/components/LangSwitch";
import { CommandMenu, JumpHint, type JumpItem, type JumpText } from "./CommandMenu";
import { ActionFeedback } from "./ActionFeedback";
import { NavProgress } from "./NavProgress";

export type JumpSetup = { text: JumpText; groups: { pages: string; actions: string; account: string }; actions?: { href: string; label: string }[] };

export type ShellText = { notifications: string; profile: string; website: string; install: string; logout: string; more: string; search?: string };
const EN: ShellText = { notifications: "Notifications", profile: "My profile", website: "Website", install: "Install the app", logout: "Log out", more: "More" };

export type NavItem = { href: string; label: string; section?: string; icon?: string; short?: string };

export function Shell({
  nav, tabs, who, role, unread, home, children, dir = "ltr", search, profile, text = EN, lang, jump,
}: {
  nav: NavItem[]; tabs: NavItem[]; who: string; role: string; unread: number; home: string; children: React.ReactNode; dir?: "ltr" | "rtl";
  search?: string; profile?: string; text?: ShellText; lang?: string; jump?: JumpSetup;
}) {
  const jumpItems: JumpItem[] = jump
    ? [
        ...nav.map((n) => ({ href: n.href, label: n.label, group: jump.groups.pages, icon: n.icon })),
        ...(jump.actions ?? []).map((a) => ({ href: a.href, label: a.label, group: jump.groups.actions, icon: "plus" })),
        { href: `${home}/notifications`, label: text.notifications, group: jump.groups.account, icon: "bell" },
        ...(profile ? [{ href: profile, label: text.profile, group: jump.groups.account, icon: "user" }] : []),
        { href: "/", label: text.website, group: jump.groups.account, icon: "web" },
      ]
    : [];
  let lastSection: string | undefined;
  const row = "app-row flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#cfd6da] hover:bg-ink-3";
  const extras = (
    <>
      {profile && <Link href={profile} className={row}><Icon name="user" size={18} />{text.profile}</Link>}
      <Link href="/" className={row}><Icon name="web" size={18} />{text.website}</Link>
      <InstallButton className={`${row} w-full`} label={text.install} icon />
      <form action={logout}><button className={`${row} w-full text-start`}><Icon name="logout" size={18} />{text.logout}</button></form>
      {lang && <div className="px-3 pt-2"><LangSwitch current={lang} dark /></div>}
    </>
  );
  return (
    <div dir={dir} className="grid min-h-screen max-md:grid-rows-[auto_1fr] md:grid-cols-[240px_1fr] print:block">
      {/* Desktop sidebar */}
      <div className="hidden bg-ink md:block print:hidden">
      <aside className="app-side sticky top-0 flex h-screen flex-col overflow-y-auto p-4 pt-5 text-white">
        <div className="mb-5 px-2"><Logo h={38} href={home} /></div>
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-ink-3/60 p-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px_10px_15px_11px] bg-orange text-lg font-black text-white" aria-hidden>{who.slice(0, 1)}</span>
          <div className="min-w-0 text-xs text-[#9aa6ad]"><strong className="block truncate text-sm text-white">{who}</strong><span className="block truncate">{role}</span></div>
        </div>
        {search && (
          <form action={search} className="mb-3">
            <label className="flex items-center gap-2 rounded-xl bg-ink-3 px-3 py-2 text-sm text-[#9aa6ad]">
              <Icon name="search" size={16} />
              <input name="q" placeholder={text.search ?? "Search…"} className="w-full bg-transparent text-white outline-none placeholder:text-[#7d8a92]" aria-label={text.search ?? "Search"} />
              {jump && <JumpHint label={jump.text.placeholder} />}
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
            <Icon name="bell" size={18} />{text.notifications} {unread > 0 && <span className="rounded-full bg-orange px-2 text-xs font-bold text-white">{unread}</span>}
          </Link>
          {extras}
        </div>
      </aside>
      </div>

      {/* Phone top bar */}
      <header className="app-top sticky top-0 z-30 flex items-center gap-3 bg-ink px-4 py-2.5 text-white md:hidden print:hidden">
        <Logo h={30} href={home} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#cfd6da]">{who}</span>
        {search && <Link href={search} className="rounded-full p-2 hover:bg-ink-3" aria-label={text.search ?? "Search"}><Icon name="search" /></Link>}
        <Link href={`${home}/notifications`} className="relative rounded-full p-2 hover:bg-ink-3" aria-label={`${text.notifications}${unread ? `, ${unread} new` : ""}`}>
          <Icon name="bell" />
          {unread > 0 && <span className="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-orange px-1 text-center text-[11px] font-bold">{unread}</span>}
        </Link>
      </header>

      <main className="app-main min-w-0 bg-panel px-4 pb-28 pt-5 md:px-8 md:py-7 print:bg-white print:p-0">{children}</main>
      <MobileTabs tabs={tabs} nav={nav} extra={extras} more={text.more} />
      {jump && <CommandMenu items={jumpItems} search={search} text={jump.text} />}
      <ActionFeedback lang={lang} />
      <NavProgress />
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-[24px] font-black leading-tight tracking-tight md:text-[30px]">{title}</h1>
        <span className="ph-bar mt-2 block h-1 w-14 rounded-full" aria-hidden />
        {sub && <p className="mt-2 text-ink-2">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** An empty list: a calm box with the three brand colours, so a blank screen still looks finished. */
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="empty grid place-items-center gap-3 rounded-2xl border-2 border-dashed border-line px-6 py-8 text-center text-sm text-ink-2">
      <span className="empty-mark" aria-hidden><i /><i /><i /></span>
      <p>{children}</p>
    </div>
  );
}
