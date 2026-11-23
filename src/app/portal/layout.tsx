import { Shell, type NavItem } from "@/components/app/Shell";
import { requireClient } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClient();
  const [unread, posts] = await Promise.all([
    db.notification.count({ where: { userId: user.id, read: false } }),
    db.contentPost.count({ where: { clientId: user.client.id } }),
  ]);
  const projects: NavItem = { href: "/portal", label: "My projects", short: "Projects", icon: "projects" };
  const ideas: NavItem = { href: "/portal/ideas", label: "Ideas", icon: "ideas" };
  const studio: NavItem = { href: "/portal/studio", label: "Shoshi Studio", short: "Studio", icon: "studio" };
  const files: NavItem = { href: "/portal/files", label: "Files", icon: "files" };
  const content: NavItem = { href: "/portal/content", label: "Content calendar", short: "Content", icon: "content" };
  const nav: NavItem[] = [
    projects, ...(posts ? [content] : []), ideas, studio, files,
    { href: "/portal/invoices", label: "Invoices", icon: "invoices" },
    { href: "/portal/brand", label: "Brand kit", icon: "brand" },
  ];
  return (
    <Shell home="/portal" who={user.client.company} role={`Client · ${user.client.points} points`} unread={unread} nav={nav} tabs={[projects, posts ? content : ideas, studio, files]} profile="/portal/profile">
      {children}
    </Shell>
  );
}
