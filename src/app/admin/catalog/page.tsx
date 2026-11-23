import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { deletePortfolio, saveOffer, savePackage, savePortfolio } from "@/app/actions/admin";
import { SIDE_LABEL } from "@/lib/constants";

export const metadata = { title: "Packages and website" };

function PackageForm({ p }: { p?: Awaited<ReturnType<typeof db.package.findFirst>> }) {
  const f = (p?.features ?? {}) as { en?: string[]; ku?: string[]; ar?: string[] };
  const feats = (f.en ?? []).join("\n");
  return (
    <form action={savePackage} className="card">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="card-title">{p ? p.nameEn : "New package"} {p && <span className={p.side === "DEV" ? "pill-o" : p.side === "BOTH" ? "pill-y" : "pill-t"}>{SIDE_LABEL[p.side]}</span>}</div>
      <div className="grid grid-cols-3 gap-2">
        <input name="nameEn" defaultValue={p?.nameEn} className="input" placeholder="Name (English)" aria-label="Name English" required />
        <input name="nameKu" defaultValue={p?.nameKu ?? ""} className="input" placeholder="ناو (کوردی)" aria-label="Name Kurdish" dir="rtl" />
        <input name="nameAr" defaultValue={p?.nameAr ?? ""} className="input" placeholder="الاسم (عربي)" aria-label="Name Arabic" dir="rtl" />
        <select name="side" defaultValue={p?.side} className="input" aria-label="Side"><option value="PRODUCTION">Production</option><option value="DEV">Dev</option><option value="BOTH">Both</option></select>
        <input name="priceUsd" type="number" defaultValue={p?.priceUsd ?? ""} className="input" placeholder="Price USD (empty = quote)" aria-label="Price" />
        <select name="priceUnit" defaultValue={p?.priceUnit} className="input" aria-label="Price unit"><option value="month">per month</option><option value="once">one time</option><option value="event">per event</option><option value="from">from</option></select>
      </div>
      <textarea name="features" defaultValue={feats} className="input mt-2 min-h-24" placeholder="What is included, one per line" aria-label="Features" />
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-teal-d">Kurdish and Arabic text</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <textarea name="featuresKu" defaultValue={(f.ku ?? []).join("\n")} className="input min-h-24" placeholder="Kurdish, one per line, same order" aria-label="Features Kurdish" dir="rtl" />
          <textarea name="featuresAr" defaultValue={(f.ar ?? []).join("\n")} className="input min-h-24" placeholder="Arabic, one per line, same order" aria-label="Features Arabic" dir="rtl" />
        </div>
      </details>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1"><input type="checkbox" name="popular" defaultChecked={p?.popular} /> Most popular</label>
        <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={p ? p.active : true} /> Show on website</label>
        <label className="flex items-center gap-1">Order <input name="sortOrder" type="number" defaultValue={p?.sortOrder ?? 0} className="input w-16 py-1" /></label>
        <Submit className="btn-d btn-sm ms-auto">Save</Submit>
      </div>
    </form>
  );
}

export default async function Catalog() {
  await requireAdmin();
  const [packages, offers, work] = await Promise.all([
    db.package.findMany({ orderBy: [{ side: "asc" }, { sortOrder: "asc" }] }),
    db.offer.findMany({ orderBy: { createdAt: "desc" } }),
    db.portfolioItem.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  return (
    <>
      <PageHead title="Packages and website" sub="Change packages, prices, offers and portfolio. The website updates at once." />
      <h2 className="mb-3 text-lg font-black">Packages</h2>
      <div className="grid gap-4 xl:grid-cols-2">{packages.map((p) => <PackageForm key={p.id} p={p} />)}<PackageForm /></div>
      <h2 className="mb-3 mt-8 text-lg font-black">Offers</h2>
      <div className="grid gap-4 xl:grid-cols-2">
        {[...offers, null].map((o, i) => (
          <form key={o?.id ?? `new${i}`} action={saveOffer} className="card">
            {o && <input type="hidden" name="id" value={o.id} />}
            <div className="card-title">{o ? o.titleEn : "New offer"}</div>
            <input name="titleEn" defaultValue={o?.titleEn} className="input" placeholder="Title (English)" aria-label="Title English" required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input name="titleKu" defaultValue={o?.titleKu ?? ""} className="input" placeholder="ناونیشان (کوردی)" aria-label="Title Kurdish" dir="rtl" />
              <input name="titleAr" defaultValue={o?.titleAr ?? ""} className="input" placeholder="العنوان (عربي)" aria-label="Title Arabic" dir="rtl" />
            </div>
            <textarea name="bodyEn" defaultValue={o?.bodyEn} className="input mt-2" placeholder="Details" aria-label="Details" required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <textarea name="bodyKu" defaultValue={o?.bodyKu ?? ""} className="input" placeholder="Details (Kurdish)" aria-label="Details Kurdish" dir="rtl" />
              <textarea name="bodyAr" defaultValue={o?.bodyAr ?? ""} className="input" placeholder="Details (Arabic)" aria-label="Details Arabic" dir="rtl" />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <select name="side" defaultValue={o?.side} className="input" aria-label="Side"><option value="PRODUCTION">Production</option><option value="DEV">Dev</option><option value="BOTH">Both</option></select>
              <input name="badge" defaultValue={o?.badge ?? ""} className="input" placeholder="Badge (-20%)" aria-label="Badge" />
              <input name="endsAt" type="date" defaultValue={iso(o?.endsAt ?? null)} className="input" aria-label="Ends" />
            </div>
            <div className="mt-2 flex items-center gap-3 text-sm"><label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={o ? o.active : true} /> Show</label><Submit className="btn-d btn-sm ms-auto">Save</Submit></div>
          </form>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-black">Portfolio and case studies</h2>
      <p className="mb-3 text-sm text-ink-2">Each item gets its own page on the website. Fill in the challenge, what you did and the results to make it a full case study.</p>
      <div className="grid gap-4 xl:grid-cols-2">
        {[...work, null].map((w, i) => (
          <div key={w?.id ?? `new${i}`} className="card">
            <form action={savePortfolio}>
              {w && <input type="hidden" name="id" value={w.id} />}
              <div className="card-title">
                {w ? w.title : "Add work"}
                {w?.featured && <span className="pill-y">Home page</span>}
                {w?.slug && <a href={`/work/${w.slug}`} target="_blank" className="ms-auto text-xs font-semibold text-teal-d hover:underline">View page</a>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="title" defaultValue={w?.title} className="input" placeholder="Title" aria-label="Title" required />
                <input name="client" defaultValue={w?.client ?? ""} className="input" placeholder="Client" aria-label="Client" />
              </div>
              <input name="summary" defaultValue={w?.summary ?? ""} className="input mt-2" placeholder="One line about it" aria-label="Summary" />
              <div className="mt-2 grid grid-cols-4 gap-2">
                <select name="side" defaultValue={w?.side} className="input" aria-label="Side"><option value="PRODUCTION">Production</option><option value="DEV">Dev</option></select>
                <select name="category" defaultValue={w?.category} className="input" aria-label="Category">{["reel", "brand", "event", "web", "app", "system", "hardware"].map((c) => <option key={c}>{c}</option>)}</select>
                <select name="color" defaultValue={w?.color} className="input" aria-label="Frame colour"><option value="teal">Teal</option><option value="orange">Orange</option><option value="yellow">Yellow</option></select>
                <input name="year" type="number" defaultValue={w?.year ?? ""} className="input" placeholder="Year" aria-label="Year" />
              </div>
              <details className="mt-2 text-sm" open={!w}>
                <summary className="cursor-pointer font-semibold text-teal-d">Case study</summary>
                <textarea name="challenge" defaultValue={w?.challenge ?? ""} className="input mt-2" placeholder="The challenge: what did the client need?" aria-label="Challenge" />
                <textarea name="solution" defaultValue={w?.solution ?? ""} className="input mt-2" placeholder="What we did" aria-label="Solution" />
                <textarea name="results" defaultValue={w?.results ?? ""} className="input mt-2" placeholder="Results, one per line (120k views in 7 days)" aria-label="Results" />
              </details>
              <div className="mt-2 flex items-center gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={w?.featured} /> Show on home page</label>
                <Submit className="btn-d btn-sm ms-auto">{w ? "Save" : "Add"}</Submit>
              </div>
            </form>
            {w && <form action={deletePortfolio} className="mt-1 text-end"><input type="hidden" name="id" value={w.id} /><button className="text-xs text-ink-2 hover:text-bad">Remove</button></form>}
          </div>
        ))}
      </div>
    </>
  );
}
