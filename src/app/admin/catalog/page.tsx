import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { deletePortfolio, saveOffer, savePackage, savePortfolio, setReview } from "@/app/actions/admin";
import { SIDE_LABEL } from "@/lib/constants";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";

const WORK_CATS = [k("reel"), k("brand"), k("event"), k("web"), k("app"), k("system"), k("hardware")];

export const metadata = { title: "Packages and website" };

async function PackageForm({ p }: { p?: Awaited<ReturnType<typeof db.package.findFirst>> }) {
  const { t } = await getAdminT();
  const f = (p?.features ?? {}) as { en?: string[]; ku?: string[]; ar?: string[] };
  const feats = (f.en ?? []).join("\n");
  return (
    <form action={savePackage} className="card">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="card-title">{p ? p.nameEn : t("New package")} {p && <span className={p.side === "DEV" ? "pill-o" : p.side === "BOTH" ? "pill-y" : "pill-t"}>{t(SIDE_LABEL[p.side])}</span>}</div>
      <div className="grid grid-cols-3 gap-2">
        <input name="nameEn" defaultValue={p?.nameEn} className="input" placeholder={t("Name (English)")} aria-label={t("Name (English)")} required />
        <input name="nameKu" defaultValue={p?.nameKu ?? ""} className="input" placeholder="ناو (کوردی)" aria-label={t("Name (Kurdish)")} dir="rtl" />
        <input name="nameAr" defaultValue={p?.nameAr ?? ""} className="input" placeholder="الاسم (عربي)" aria-label={t("Name (Arabic)")} dir="rtl" />
        <select name="side" defaultValue={p?.side} className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option><option value="BOTH">{t("Both")}</option></select>
        <input name="priceUsd" type="number" defaultValue={p?.priceUsd ?? ""} className="input" placeholder={t("Price USD (empty = quote)")} aria-label={t("Price")} />
        <select name="priceUnit" defaultValue={p?.priceUnit} className="input" aria-label={t("Price unit")}><option value="month">{t("per month")}</option><option value="once">{t("one time")}</option><option value="event">{t("per event")}</option><option value="from">{t("from")}</option></select>
      </div>
      <textarea name="features" defaultValue={feats} className="input mt-2 min-h-24" placeholder={t("What is included, one per line")} aria-label={t("What is included, one per line")} />
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-teal-d">{t("Kurdish and Arabic text")}</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <textarea name="featuresKu" defaultValue={(f.ku ?? []).join("\n")} className="input min-h-24" placeholder={t("Kurdish, one per line, same order")} aria-label={t("Kurdish, one per line, same order")} dir="rtl" />
          <textarea name="featuresAr" defaultValue={(f.ar ?? []).join("\n")} className="input min-h-24" placeholder={t("Arabic, one per line, same order")} aria-label={t("Arabic, one per line, same order")} dir="rtl" />
        </div>
      </details>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1"><input type="checkbox" name="popular" defaultChecked={p?.popular} /> {t("Most popular")}</label>
        <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={p ? p.active : true} /> {t("Show on website")}</label>
        <label className="flex items-center gap-1">{t("Order")} <input name="sortOrder" type="number" defaultValue={p?.sortOrder ?? 0} className="input w-16 py-1" /></label>
        <label className="flex items-center gap-1">{t("Reels a month")} <input name="reelsPerMonth" type="number" min="0" defaultValue={p?.reelsPerMonth ?? ""} className="input w-16 py-1" /></label>
        <label className="flex items-center gap-1">{t("Designs a month")} <input name="designsPerMonth" type="number" min="0" defaultValue={p?.designsPerMonth ?? ""} className="input w-16 py-1" /></label>
        <Submit className="btn-d btn-sm ms-auto">{t("Save")}</Submit>
      </div>
    </form>
  );
}

export default async function Catalog() {
  await requireAdmin();
  const { t } = await getAdminT();
  const [packages, offers, work, reviews] = await Promise.all([
    db.package.findMany({ orderBy: [{ side: "asc" }, { sortOrder: "asc" }] }),
    db.offer.findMany({ orderBy: { createdAt: "desc" } }),
    db.portfolioItem.findMany({ orderBy: { sortOrder: "asc" } }),
    db.review.findMany({ include: { client: true, project: true }, orderBy: [{ approved: "asc" }, { createdAt: "desc" }] }),
  ]);
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  return (
    <>
      <PageHead title={t("Packages and website")} sub={t("Change packages, prices, offers and portfolio. The website updates at once.")} />
      <h2 className="mb-3 text-lg font-black">{t("Packages")}</h2>
      <div className="grid gap-4 xl:grid-cols-2">{packages.map((p) => <PackageForm key={p.id} p={p} />)}<PackageForm /></div>
      <h2 id="reviews" className="mb-3 mt-8 text-lg font-black">{t("Client reviews")}</h2>
      <p className="mb-3 text-sm text-ink-2">{t("Clients rate a project when it is delivered. Approved reviews show on the home page (best 3).")}</p>
      <div className="grid gap-4 xl:grid-cols-3">
        {reviews.length === 0 && <p className="text-sm text-ink-2">{t("No reviews yet.")}</p>}
        {reviews.map((r) => (
          <div key={r.id} className={`card ${r.approved ? "" : "border-yellow"}`}>
            <div className="card-title"><span className="tracking-widest text-yellow">{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></span>{r.approved ? <span className="pill-g">{t("On website")}</span> : <span className="pill-y">{t("Waiting for you")}</span>}</div>
            <p className="text-sm">“{r.text}”</p>
            <p className="mt-2 text-xs font-bold text-ink-2">{r.name}{r.project ? ` · ${r.project.title}` : ""}</p>
            <div className="mt-3 flex gap-2">
              <form action={setReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="act" value={r.approved ? "hide" : "show"} /><Submit className={r.approved ? "btn-ghost btn-sm" : "btn-t btn-sm"}>{r.approved ? t("Hide") : t("Show on website")}</Submit></form>
              <form action={setReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="act" value="delete" /><button data-confirm="" className="text-xs text-ink-2 hover:text-bad">{t("Delete")}</button></form>
            </div>
          </div>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-black">{t("Offers")}</h2>
      <div className="grid gap-4 xl:grid-cols-2">
        {[...offers, null].map((o, i) => (
          <form key={o?.id ?? `new${i}`} action={saveOffer} className="card">
            {o && <input type="hidden" name="id" value={o.id} />}
            <div className="card-title">{o ? o.titleEn : t("New offer")}</div>
            <input name="titleEn" defaultValue={o?.titleEn} className="input" placeholder={t("Title (English)")} aria-label={t("Title (English)")} required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input name="titleKu" defaultValue={o?.titleKu ?? ""} className="input" placeholder="ناونیشان (کوردی)" aria-label={t("Title (Kurdish)")} dir="rtl" />
              <input name="titleAr" defaultValue={o?.titleAr ?? ""} className="input" placeholder="العنوان (عربي)" aria-label={t("Title (Arabic)")} dir="rtl" />
            </div>
            <textarea name="bodyEn" defaultValue={o?.bodyEn} className="input mt-2" placeholder={t("Details")} aria-label={t("Details")} required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <textarea name="bodyKu" defaultValue={o?.bodyKu ?? ""} className="input" placeholder={t("Details (Kurdish)")} aria-label={t("Details (Kurdish)")} dir="rtl" />
              <textarea name="bodyAr" defaultValue={o?.bodyAr ?? ""} className="input" placeholder={t("Details (Arabic)")} aria-label={t("Details (Arabic)")} dir="rtl" />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <select name="side" defaultValue={o?.side} className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option><option value="BOTH">{t("Both")}</option></select>
              <input name="badge" defaultValue={o?.badge ?? ""} className="input" placeholder={t("Badge (-20%)")} aria-label={t("Badge (-20%)")} />
              <input name="endsAt" type="date" defaultValue={iso(o?.endsAt ?? null)} className="input" aria-label={t("Ends")} />
            </div>
            <div className="mt-2 flex items-center gap-3 text-sm"><label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={o ? o.active : true} /> {t("Show")}</label><Submit className="btn-d btn-sm ms-auto">{t("Save")}</Submit></div>
          </form>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-black">{t("Portfolio and case studies")}</h2>
      <p className="mb-3 text-sm text-ink-2">{t("Each item gets its own page on the website. Fill in the challenge, what you did and the results to make it a full case study.")}</p>
      <div className="grid gap-4 xl:grid-cols-2">
        {[...work, null].map((w, i) => (
          <div key={w?.id ?? `new${i}`} className="card">
            <form action={savePortfolio}>
              {w && <input type="hidden" name="id" value={w.id} />}
              <div className="card-title">
                {w ? w.title : t("Add work")}
                {w?.featured && <span className="pill-y">{t("Home page")}</span>}
                {w?.slug && <a href={`/work/${w.slug}`} target="_blank" className="ms-auto text-xs font-semibold text-teal-d hover:underline">{t("View page")}</a>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="title" defaultValue={w?.title} className="input" placeholder={t("Title")} aria-label={t("Title")} required />
                <input name="client" defaultValue={w?.client ?? ""} className="input" placeholder={t("Client")} aria-label={t("Client")} />
              </div>
              <input name="summary" defaultValue={w?.summary ?? ""} className="input mt-2" placeholder={t("One line about it")} aria-label={t("One line about it")} />
              <div className="mt-2 grid grid-cols-4 gap-2">
                <select name="side" defaultValue={w?.side} className="input" aria-label={t("Side")}><option value="PRODUCTION">{t("Production")}</option><option value="DEV">{t("Dev")}</option></select>
                <select name="category" defaultValue={w?.category} className="input" aria-label={t("Category")}>{WORK_CATS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
                <select name="color" defaultValue={w?.color} className="input" aria-label={t("Frame colour")}><option value="teal">{t("Teal")}</option><option value="orange">{t("Orange")}</option><option value="yellow">{t("Yellow")}</option></select>
                <input name="year" type="number" defaultValue={w?.year ?? ""} className="input" placeholder={t("Year")} aria-label={t("Year")} />
              </div>
              <details className="mt-2 text-sm" open={!w}>
                <summary className="cursor-pointer font-semibold text-teal-d">{t("Case study")}</summary>
                <textarea name="challenge" defaultValue={w?.challenge ?? ""} className="input mt-2" placeholder={t("The challenge: what did the client need?")} aria-label={t("The challenge: what did the client need?")} />
                <textarea name="solution" defaultValue={w?.solution ?? ""} className="input mt-2" placeholder={t("What we did")} aria-label={t("What we did")} />
                <textarea name="results" defaultValue={w?.results ?? ""} className="input mt-2" placeholder={t("Results, one per line (120k views in 7 days)")} aria-label={t("Results, one per line (120k views in 7 days)")} />
              </details>
              <div className="mt-2 flex items-center gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={w?.featured} /> {t("Show on home page")}</label>
                <Submit className="btn-d btn-sm ms-auto">{w ? t("Save") : t("Add")}</Submit>
              </div>
            </form>
            {w && <form action={deletePortfolio} className="mt-1 text-end"><input type="hidden" name="id" value={w.id} /><button data-confirm="" className="text-xs text-ink-2 hover:text-bad">{t("Remove")}</button></form>}
          </div>
        ))}
      </div>
    </>
  );
}
