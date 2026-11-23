import { requireStaff } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Studio } from "@/components/studio/Studio";
import { STUDIO_TEXT } from "@/components/studio/studio-text";
import { getAdminT } from "@/lib/admin-i18n";

export default async function StaffStudio() {
  await requireStaff();
  const { t, locale } = await getAdminT();
  return (
    <>
      <PageHead title={t("Shoshi Studio")} sub={t("Quick edits for the team. Download the result and upload it to a project.")} />
      <Studio brandColors={["#4bb8d0", "#e8622c", "#f5c842"]} t={STUDIO_TEXT[locale]} />
    </>
  );
}
