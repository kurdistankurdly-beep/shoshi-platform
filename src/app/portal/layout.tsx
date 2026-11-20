import { Shell } from "@/components/app/Shell";
import { requireClient } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireClient();
  const unread = await db.notification.count({ where: { userId: user.id, read: false } });
  return (
    <Shell
      home="/portal"
      who={user.client.company}
      role={`Client · ${user.client.points} points`}
      unread={unread}
      nav={[
        { href: "/portal", label: "My projects" },
        { href: "/portal/ideas", label: "Ideas" },
        { href: "/portal/studio", label: "Shoshi Studio" },
        { href: "/portal/files", label: "Files" },
        { href: "/portal/invoices", label: "Invoices" },
        { href: "/portal/brand", label: "Brand kit" },
      ]}
    >
      {children}
    </Shell>
  );
}
