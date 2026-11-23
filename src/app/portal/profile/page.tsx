import { PageHead } from "@/components/app/Shell";
import { ProfileForms } from "@/components/app/ProfileForms";
import { requireClient } from "@/lib/auth";
import { getPortalDict } from "@/lib/portal-i18n";

export const metadata = { title: "My profile" };

export default async function Profile() {
  const me = await requireClient();
  const x = (await getPortalDict()).p.profile;
  return (
    <>
      <PageHead title={x.title} sub={me.client.company} />
      <ProfileForms t={x} staff={false} user={{ name: me.name, email: me.email, phone: me.phone, jobTitle: null, bio: null }} />
    </>
  );
}
