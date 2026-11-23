import { requireClient } from "@/lib/auth";
import { NotificationsPage } from "@/components/app/Notifications";
import { getPortalDict } from "@/lib/portal-i18n";
export default async function Page() {
  const user = await requireClient();
  const { p, locale } = await getPortalDict();
  return <NotificationsPage userId={user.id} text={p.notes} locale={locale} push={p.push} />;
}
