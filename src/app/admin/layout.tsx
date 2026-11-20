import { Shell, type NavItem } from "@/components/app/Shell";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/constants";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const unread = await db.notification.count({ where: { userId: user.id, read: false } });
  const admin = ADMIN_ROLES.includes(user.role);
  const nav: NavItem[] = [
    { href: "/admin", label: admin ? "Overview" : "My day", section: "Work" },
    { href: "/admin/tasks", label: "Tasks", section: "Work" },
    { href: "/admin/projects", label: "Projects", section: "Work" },
    { href: "/admin/equipment", label: "Equipment", section: "Work" },
    { href: "/admin/studio", label: "Shoshi Studio", section: "Work" },
    ...(admin
      ? ([
          { href: "/admin/finance", label: "Money and profit", section: "Business" },
          { href: "/admin/clients", label: "Clients", section: "Business" },
          { href: "/admin/ideas", label: "Client ideas", section: "Business" },
          { href: "/admin/strategy", label: "Strategy and sales", section: "Business" },
          { href: "/admin/catalog", label: "Packages and website", section: "Business" },
          { href: "/admin/team", label: "Team", section: "Business" },
        ] as NavItem[])
      : [{ href: "/admin/strategy", label: "Goals", section: "Work" } as NavItem]),
  ];
  return <Shell home="/admin" who={user.name} role={ROLE_LABEL[user.role]} unread={unread} nav={nav}>{children}</Shell>;
}
