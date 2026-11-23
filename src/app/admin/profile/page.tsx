import { PageHead } from "@/components/app/Shell";
import { ProfileForms } from "@/components/app/ProfileForms";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "My profile" };

export default async function Profile() {
  const me = await requireStaff();
  return (
    <>
      <PageHead title="My profile" sub={me.showOnSite ? "You are shown on the website team page." : "Your title and bio show on the website if the owner turns it on."} />
      <ProfileForms staff user={{ name: me.name, email: me.email, phone: me.phone, jobTitle: me.jobTitle, bio: me.bio }} />
    </>
  );
}
