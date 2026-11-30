import { periodOf } from "@/lib/money";
import { Shell, type NavItem } from "@/components/app/Shell";
import { requireClient } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPortalDict } from "@/lib/portal-i18n";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClient();
  const { p, locale, dir } = await getPortalDict();
  const [unread, posts] = await Promise.all([
    db.notification.count({ where: { userId: user.id, read: false } }),
    db.contentPost.count({ where: { clientId: user.client.id } }),
  ]);
  const n = p.nav;
  const projects: NavItem = { href: "/portal", label: n.projects, short: n.projectsShort, icon: "projects" };
  const ideas: NavItem = { href: "/portal/ideas", label: n.ideas, icon: "ideas" };
  const studio: NavItem = { href: "/portal/studio", label: n.studio, short: n.studioShort, icon: "studio" };
  const files: NavItem = { href: "/portal/files", label: n.files, icon: "files" };
  const shoot: NavItem = { href: "/portal/shoots", label: n.shoot, short: n.shootShort, icon: "calendar" };
  const content: NavItem = { href: "/portal/content", label: n.content, short: n.contentShort, icon: "content" };
  const nav: NavItem[] = [
    projects, ...(posts ? [content] : []), shoot, ideas, studio, files,
    { href: "/portal/invoices", label: n.invoices, icon: "invoices" },
    { href: "/portal/brand", label: n.brand, icon: "brand" },
    { href: "/portal/support", label: n.support, icon: "support" },
    { href: "/portal/refer", label: n.refer, icon: "clients" },
    { href: `/recap/${user.client.id}/${periodOf(new Date())}`, label: p.recap.nav, icon: "history" },
  ];
  return (
    <Shell
      home="/portal" who={user.client.company} role={`${n.client} · ${user.client.points} ${n.points}`} unread={unread} nav={nav}
      tabs={[projects, posts ? content : ideas, studio, files]} profile="/portal/profile" dir={dir} lang={locale}
      text={{ notifications: n.notifications, profile: n.profile, website: n.website, install: n.install, logout: n.logout, more: n.more }}
      jump={{ text: p.jump, groups: { pages: p.jump.pages, actions: p.jump.actions, account: p.jump.account } }}
    >
      {children}
    </Shell>
  );
}
