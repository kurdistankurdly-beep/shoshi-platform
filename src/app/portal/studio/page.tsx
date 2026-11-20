import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Studio } from "@/components/studio/Studio";
import { saveStudioExport } from "@/app/actions/portal";

export const metadata = { title: "Shoshi Studio" };

export default async function StudioPage() {
  const user = await requireClient();
  const kit = (user.client.brandKit as { colors?: string[] } | null) ?? {};
  return (
    <>
      <PageHead title="Shoshi Studio" sub="Edit your photos and videos. Your brand colours are ready in the colour picker." />
      <Studio brandColors={kit.colors ?? []} save={saveStudioExport} />
    </>
  );
}
