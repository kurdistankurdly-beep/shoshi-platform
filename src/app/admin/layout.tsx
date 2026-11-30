import { Shell, type NavItem } from "@/components/app/Shell";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/constants";
import { getAdminT } from "@/lib/admin-i18n";
import { canSupport } from "@/lib/tickets";
import { RunningTimer } from "@/components/app/RunningTimer";
import { QuickAdd } from "@/components/app/QuickAdd";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const { t, dir, locale } = await getAdminT();
  const W = t("Work"), B = t("Business");
  const unread = await db.notification.count({ where: { userId: user.id, read: false } });
  const timed = user.timerTaskId && user.timerStart ? await db.task.findUnique({ where: { id: user.timerTaskId }, select: { title: true, projectId: true } }) : null;
  const admin = ADMIN_ROLES.includes(user.role);
  const content = admin || user.role === "DESIGNER" || user.role === "EDITOR";
  const home: NavItem = { href: "/admin", label: admin ? t("Overview") : t("My day"), short: admin ? t("Home") : t("My day"), section: W, icon: "home" };
  const tasks: NavItem = { href: "/admin/tasks", label: t("Tasks"), section: W, icon: "tasks" };
  const calendar: NavItem = { href: "/admin/calendar", label: t("Calendar"), section: W, icon: "calendar" };
  const projects: NavItem = { href: "/admin/projects", label: t("Projects"), section: W, icon: "projects" };
  const money: NavItem = { href: "/admin/finance", label: t("Money and profit"), short: t("Money"), section: B, icon: "money" };
  const nav: NavItem[] = [
    home, calendar, tasks, projects,
    ...(content ? [{ href: "/admin/content", label: t("Content plan"), section: W, icon: "content" }] : []),
    { href: "/admin/equipment", label: t("Equipment"), section: W, icon: "gear" },
    { href: "/admin/time-off", label: t("Time off"), section: W, icon: "away" },
    ...(user.role !== "OWNER" ? [{ href: "/admin/pay", label: t("My pay"), section: W, icon: "money" }] : []),
    { href: "/admin/studio", label: t("Shoshi Studio"), short: t("Studio"), section: W, icon: "studio" },
    ...(canSupport(user.role) ? [{ href: "/admin/support", label: t("Support"), section: W, icon: "support" }] : []),
    ...(admin
      ? [
          money,
          { href: "/admin/clients", label: t("Clients"), section: B, icon: "clients" },
          { href: "/admin/ideas", label: t("Client ideas"), section: B, icon: "ideas" },
          { href: "/admin/strategy", label: t("Strategy and sales"), section: B, icon: "strategy" },
          { href: "/admin/catalog", label: t("Packages and website"), section: B, icon: "catalog" },
          { href: "/admin/team", label: t("Team"), section: B, icon: "team" },
          ...(user.role === "OWNER" ? [{ href: "/admin/activity", label: t("Activity log"), section: B, icon: "history" }] : []),
        ]
      : [{ href: "/admin/strategy", label: t("Goals"), section: W, icon: "strategy" }]),
  ];
  const quick = [
    { href: "/admin/tasks#new-task", label: t("New task") },
    { href: "/admin#log-hours", label: t("Log hours") },
    ...(admin ? [{ href: "/admin/finance#add-money", label: t("Add income or expense") }, { href: "/admin/strategy#new-lead", label: t("New lead") }] : []),
    { href: "/admin/time-off", label: t("Ask for days off") },
  ];
  const tabs = admin ? [home, tasks, projects, money] : [home, tasks, calendar, projects];
  return (
    <Shell home="/admin" who={user.name} role={user.jobTitle ?? t(ROLE_LABEL[user.role])} unread={unread} nav={nav} tabs={tabs} search="/admin/search" profile="/admin/profile"
      dir={dir} lang={locale}
      jump={{
        text: { placeholder: t("Go to a page or search…"), searchAll: t("Search everything for “{q}”"), none: t("Nothing matches."), close: t("Close menu") },
        groups: { pages: t("Pages"), actions: t("Quick add"), account: t("Account") },
        actions: [...quick, ...(admin ? [{ href: "/admin/clients#add-client", label: t("Add client") }, { href: "/admin/projects#new-project", label: t("New project") }, { href: "/admin/finance#new-invoice", label: t("New invoice") }, { href: "/admin/finance/statements", label: t("Statements") }] : [])],
      }}
      text={{ notifications: t("Notifications"), profile: t("My profile"), website: t("Website"), install: t("Install the app"), logout: t("Log out"), more: t("More"), search: t("Search…") }}
    >
      {timed && <RunningTimer title={timed.title} start={user.timerStart!.toISOString()} label={t("Timer running")} stop={t("Stop timer")} href={timed.projectId ? `/admin/projects/${timed.projectId}` : "/admin/tasks"} />}
      {children}
      <QuickAdd label={t("Add")} items={quick} />
    </Shell>
  );
}
