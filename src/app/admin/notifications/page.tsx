import { requireStaff } from "@/lib/auth";
import { NotificationsPage } from "@/components/app/Notifications";
import { getAdminT } from "@/lib/admin-i18n";
import { getPortalDict } from "@/lib/portal-i18n";
export default async function Page() {
  const user = await requireStaff();
  const { t, locale } = await getAdminT();
  const { p } = await getPortalDict();
  return <NotificationsPage userId={user.id} locale={locale} text={{ title: t("Notifications"), readAll: t("Mark all as read"), empty: t("No notifications.") }} push={p.push} />;
}
