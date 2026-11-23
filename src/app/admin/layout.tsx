import { Shell, type NavItem } from "@/components/app/Shell";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/constants";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const unread = await db.notification.count({ where: { userId: user.id, read: false } });
  const admin = ADMIN_ROLES.includes(user.role);
  const content = admin || user.role === "DESIGNER" || user.role === "EDITOR";
  const home: NavItem = { href: "/admin", label: admin ? "Overview" : "My day", short: admin ? "Home" : "My day", section: "Work", icon: "home" };
  const tasks: NavItem = { href: "/admin/tasks", label: "Tasks", section: "Work", icon: "tasks" };
  const calendar: NavItem = { href: "/admin/calendar", label: "Calendar", section: "Work", icon: "calendar" };
  const projects: NavItem = { href: "/admin/projects", label: "Projects", section: "Work", icon: "projects" };
  const money: NavItem = { href: "/admin/finance", label: "Money and profit", short: "Money", section: "Business", icon: "money" };
  const nav: NavItem[] = [
    home, calendar, tasks, projects,
    ...(content ? [{ href: "/admin/content", label: "Content plan", section: "Work", icon: "content" }] : []),
    { href: "/admin/equipment", label: "Equipment", section: "Work", icon: "gear" },
    { href: "/admin/studio", label: "Shoshi Studio", section: "Work", icon: "studio" },
    ...(admin
      ? [
          money,
          { href: "/admin/clients", label: "Clients", section: "Business", icon: "clients" },
          { href: "/admin/ideas", label: "Client ideas", section: "Business", icon: "ideas" },
          { href: "/admin/strategy", label: "Strategy and sales", section: "Business", icon: "strategy" },
          { href: "/admin/catalog", label: "Packages and website", section: "Business", icon: "catalog" },
          { href: "/admin/team", label: "Team", section: "Business", icon: "team" },
        ]
      : [{ href: "/admin/strategy", label: "Goals", section: "Work", icon: "strategy" }]),
  ];
  const tabs = admin ? [home, tasks, projects, money] : [home, tasks, calendar, projects];
  return (
    <Shell home="/admin" who={user.name} role={user.jobTitle ?? ROLE_LABEL[user.role]} unread={unread} nav={nav} tabs={tabs} search="/admin/search" profile="/admin/profile">
      {children}
    </Shell>
  );
}
