import { requireClient } from "@/lib/auth";
import { NotificationsPage } from "@/components/app/Notifications";
import { getPortalDict } from "@/lib/portal-i18n";
export default async function Page() {
  const user = await requireClient();
  return <NotificationsPage userId={user.id} text={(await getPortalDict()).p.notes} />;
}
