import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Studio } from "@/components/studio/Studio";
import { saveStudioExport } from "@/app/actions/portal";
import { getPortalDict } from "@/lib/portal-i18n";

export const metadata = { title: "Shoshi Studio" };

export default async function StudioPage() {
  const user = await requireClient();
  const { p: t } = await getPortalDict();
  const kit = (user.client.brandKit as { colors?: string[] } | null) ?? {};
  return (
    <>
      <PageHead title={t.nav.studio} sub={t.studio.sub} />
      <div dir="ltr">
      <Studio brandColors={kit.colors ?? []} save={saveStudioExport} />
      </div>
    </>
  );
}
