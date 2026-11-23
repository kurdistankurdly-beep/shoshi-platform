import { PageHead } from "@/components/app/Shell";
import { ProfileForms } from "@/components/app/ProfileForms";
import { requireClient } from "@/lib/auth";

export const metadata = { title: "My profile" };

export default async function Profile() {
  const me = await requireClient();
  return (
    <>
      <PageHead title="My profile" sub={me.client.company} />
      <ProfileForms staff={false} user={{ name: me.name, email: me.email, phone: me.phone, jobTitle: null, bio: null }} />
    </>
  );
}
