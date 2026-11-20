import { requireClient } from "@/lib/auth";
import { NotificationsPage } from "@/components/app/Notifications";
export default async function Page() {
  const user = await requireClient();
  return <NotificationsPage userId={user.id} />;
}
