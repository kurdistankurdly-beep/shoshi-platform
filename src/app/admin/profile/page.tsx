import { PageHead } from "@/components/app/Shell";
import { ProfileForms } from "@/components/app/ProfileForms";
import { requireStaff } from "@/lib/auth";
import { getAdminT } from "@/lib/admin-i18n";

export const metadata = { title: "My profile" };

export default async function Profile() {
  const me = await requireStaff();
  const { t } = await getAdminT();
  return (
    <>
      <PageHead title={t("My profile")} sub={me.showOnSite ? t("You are shown on the website team page.") : t("Your title and bio show on the website if the owner turns it on.")} />
      <ProfileForms
        t={{ details: t("My details"), name: t("Name"), email: t("Email (used to log in)"), phone: t("Phone or WhatsApp"), save: t("Save"), pw: t("Change password"), current: t("Current password"), next: t("New password (8+ characters)"), again: t("New password again"), jobTitle: t("Job title on the website"), bio: t("Short bio on the website") }}
        staff user={{ name: me.name, email: me.email, phone: me.phone, jobTitle: me.jobTitle, bio: me.bio }} />
    </>
  );
}
