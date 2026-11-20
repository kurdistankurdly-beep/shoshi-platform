import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { deletePortfolio, saveOffer, savePackage, savePortfolio } from "@/app/actions/admin";
import { SIDE_LABEL } from "@/lib/constants";

export const metadata = { title: "Packages and website" };

function PackageForm({ p }: { p?: Awaited<ReturnType<typeof db.package.findFirst>> }) {
  const feats = p ? ((p.features as { en?: string[] }).en ?? []).join("\n") : "";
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
            <div className="mt-2 grid grid-cols-3 gap-2">
              <select name="side" defaultValue={o?.side} className="input" aria-label="Side"><option value="PRODUCTION">Production</option><option value="DEV">Dev</option><option value="BOTH">Both</option></select>
              <input name="badge" defaultValue={o?.badge ?? ""} className="input" placeholder="Badge (-20%)" aria-label="Badge" />
              <input name="endsAt" type="date" defaultValue={iso(o?.endsAt ?? null)} className="input" aria-label="Ends" />
            </div>
            <div className="mt-2 flex items-center gap-3 text-sm"><label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={o ? o.active : true} /> Show</label><Submit className="btn-d btn-sm ms-auto">Save</Submit></div>
          </form>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-black">Portfolio</h2>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="tbl"><tbody>
            {work.map((w) => (
              <tr key={w.id}>
                <td><b>{w.title}</b><span className="block text-xs text-ink-2">{w.client} · {w.summary}</span></td>
                <td className="capitalize">{w.category}</td>
                <td>{w.featured && <span className="pill-y">Home page</span>}</td>
                <td><form action={deletePortfolio}><input type="hidden" name="id" value={w.id} /><button className="text-xs text-ink-2 hover:text-bad">Remove</button></form></td>
              </tr>
            ))}
          </tbody></table>
        </div>
        <form action={savePortfolio} className="card self-start">
          <div className="card-title">Add work</div>
          <input name="title" className="input" placeholder="Title" aria-label="Title" required />
          <input name="client" className="input mt-2" placeholder="Client" aria-label="Client" />
          <input name="summary" className="input mt-2" placeholder="One line about it" aria-label="Summary" />
          <div className="mt-2 grid grid-cols-3 gap-2">
            <select name="side" className="input" aria-label="Side"><option value="PRODUCTION">Production</option><option value="DEV">Dev</option></select>
            <select name="category" className="input" aria-label="Category">{["reel", "brand", "event", "web", "app", "system", "hardware"].map((c) => <option key={c}>{c}</option>)}</select>
            <select name="color" className="input" aria-label="Frame colour"><option value="teal">Teal</option><option value="orange">Orange</option><option value="yellow">Yellow</option></select>
          </div>
          <label className="mt-2 flex items-center gap-1 text-sm"><input type="checkbox" name="featured" /> Show on home page</label>
          <div className="mt-3"><Submit>Add</Submit></div>
        </form>
      </div>
    </>
  );
}
