import { requireStaff } from "@/lib/auth";
import { NotificationsPage } from "@/components/app/Notifications";
export default async function Page() {
  const user = await requireStaff();
  return <NotificationsPage userId={user.id} />;
}
