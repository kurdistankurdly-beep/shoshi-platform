import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { saveBrandKit } from "@/app/actions/portal";

export default async function Brand() {
  const user = await requireClient();
  const kit = (user.client.brandKit as { colors?: string[]; fonts?: string[] } | null) ?? {};
  return (
    <>
      <PageHead title="Brand kit" sub="Your colours and fonts. Our designers and Shoshi Studio use them automatically." />
      <form action={saveBrandKit} className="card max-w-xl">
        <div className="mb-3 flex gap-2">{(kit.colors ?? []).map((c) => <span key={c} className="h-12 w-12 rounded-xl border border-line" style={{ background: c }} title={c} />)}</div>
        <label className="label" htmlFor="colors">Colours (hex codes, comma separated)</label>
        <input id="colors" name="colors" className="input" defaultValue={(kit.colors ?? []).join(", ")} placeholder="#4bb8d0, #e8622c" />
        <label className="label" htmlFor="fonts">Fonts</label>
        <input id="fonts" name="fonts" className="input" defaultValue={(kit.fonts ?? []).join(", ")} placeholder="Montserrat" />
        <div className="mt-4"><Submit>Save brand kit</Submit></div>
      </form>
    </>
  );
}
