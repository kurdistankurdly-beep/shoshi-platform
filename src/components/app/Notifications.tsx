import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { dateIn } from "@/lib/portal-i18n";
import { db } from "@/lib/db";
import { PageHead, Empty } from "./Shell";
import { Submit } from "./Submit";
import { readAllNotifications } from "@/app/actions/portal";
import { PushToggle, type PushText } from "./PushToggle";
import { pushPublicKey } from "@/lib/push";


export async function NotificationsPage({ userId, text = { title: "Notifications", readAll: "Mark all as read", empty: "No notifications." }, locale = "en", push }: { userId: string; text?: { title: string; readAll: string; empty: string }; locale?: Locale; push?: PushText }) {
  const list = await db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageHead title={text.title}>
        <form action={readAllNotifications}><Submit className="btn-k btn-sm">{text.readAll}</Submit></form>
      </PageHead>
      {pushPublicKey && push && <PushToggle publicKey={pushPublicKey} t={push} />}
      {list.length === 0 ? <Empty>{text.empty}</Empty> : (
        <div className="card divide-y divide-line p-0">
          {list.map((n) => (
            <Link key={n.id} href={n.href ?? "#"} className={`flex items-start gap-3 px-5 py-3 hover:bg-panel ${n.read ? "" : "bg-yellow-l/50"}`}>
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-orange"}`} />
              <span className="flex-1"><b className="text-sm">{n.title}</b>{n.body && <span className="block text-sm text-ink-2">{n.body}</span>}</span>
              <span className="text-xs text-ink-2">{dateIn(locale, n.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
