import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Studio } from "@/components/studio/Studio";
import { saveStudioExport } from "@/app/actions/portal";
import { getPortalDict } from "@/lib/portal-i18n";
import { STUDIO_TEXT } from "@/components/studio/studio-text";

export const metadata = { title: "Shoshi Studio" };

export default async function StudioPage() {
  const user = await requireClient();
  const { p: t, locale, dir } = await getPortalDict();
  const kit = (user.client.brandKit as { colors?: string[] } | null) ?? {};
  return (
    <>
      <PageHead title={t.nav.studio} sub={t.studio.sub} />
      <div dir={dir}>
      <Studio brandColors={kit.colors ?? []} save={saveStudioExport} t={STUDIO_TEXT[locale]} />
      </div>
    </>
  );
}
