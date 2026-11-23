import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { getAdminT } from "@/lib/admin-i18n";
import { APPLICATION_STATUS, APPLICATION_STATUSES, JOB_KIND_LABEL, JOB_KINDS } from "@/lib/hiring";
import { saveOpening, setApplicationStatus, toggleOpening } from "@/app/actions/hiring";

export const metadata = { title: "Hiring" };

type Opening = Awaited<ReturnType<typeof db.opening.findMany>>[number];

export default async function Hiring() {
  await requireAdmin();
  const L = await getAdminT();
  const { t } = L;
  const [apps, openings] = await Promise.all([
    db.jobApplication.findMany({ include: { opening: true }, orderBy: [{ createdAt: "desc" }], take: 100 }),
    db.opening.findMany({ include: { _count: { select: { applications: true } } }, orderBy: [{ active: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }] }),
  ]);
  const order = (s: string) => APPLICATION_STATUSES.indexOf(s as never);
  apps.sort((a, b) => order(a.status) - order(b.status));
  const fresh = apps.filter((a) => a.status === "NEW").length;
  const sides: [string, string][] = [["PRODUCTION", t("Production")], ["DEV", t("Dev")], ["BOTH", t("Both")]];

  const form = (o?: Opening) => (
    <form action={saveOpening} className="grid gap-2">
      {o && <input type="hidden" name="id" value={o.id} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <label><span className="label">{t("Side")}</span><select className="input" name="side" defaultValue={o?.side ?? "PRODUCTION"}>{sides.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label><span className="label">{t("Type")}</span><select className="input" name="kind" defaultValue={o?.kind ?? "FULL"}>{JOB_KINDS.map((v) => <option key={v} value={v}>{t(JOB_KIND_LABEL[v])}</option>)}</select></label>
      </div>
      <label><span className="label">{t("Title (English)")}</span><input className="input" name="titleEn" required maxLength={120} defaultValue={o?.titleEn} dir="ltr" /></label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label><span className="label">{t("Title (Kurdish)")}</span><input className="input" name="titleKu" maxLength={120} defaultValue={o?.titleKu ?? ""} dir="rtl" /></label>
        <label><span className="label">{t("Title (Arabic)")}</span><input className="input" name="titleAr" maxLength={120} defaultValue={o?.titleAr ?? ""} dir="rtl" /></label>
      </div>
      <label><span className="label">{t("What the job is (English)")}</span><textarea className="input min-h-20" name="descEn" maxLength={1500} defaultValue={o?.descEn ?? ""} dir="ltr" /></label>
      <label><span className="label">{t("What the job is (Kurdish)")}</span><textarea className="input min-h-20" name="descKu" maxLength={1500} defaultValue={o?.descKu ?? ""} dir="rtl" /></label>
      <label><span className="label">{t("What the job is (Arabic)")}</span><textarea className="input min-h-20" name="descAr" maxLength={1500} defaultValue={o?.descAr ?? ""} dir="rtl" /></label>
      <Submit className="btn-o btn-sm justify-self-start">{o ? t("Save") : t("Post the job")}</Submit>
    </form>
  );

  return (
    <>
      <PageHead title={t("Hiring")} sub={t("Open roles show on the website careers page. Applications land here.")}>
        <Link href="/careers" target="_blank" className="btn-ghost btn-sm">{t("See the careers page")}</Link>
      </PageHead>
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="card self-start" id="applications">
          <div className="card-title">{t("Applications")} {fresh > 0 && <span className="pill-o">{t("{n} new", { n: fresh })}</span>}</div>
          {!apps.length ? <p className="text-sm text-ink-2">{t("No applications yet. Share the careers page on Instagram.")}</p> : (
            <ul className="divide-y divide-line">
              {apps.map((a) => {
                const st = APPLICATION_STATUS[a.status];
                return (
                  <li key={a.id} className="grid gap-2 py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="text-base">{a.name}</b>
                      <span className={st.pill}>{t(st.label)}</span>
                      <span className="text-ink-2">· {a.opening ? a.opening.titleEn : t("Open application")} · {L.day(a.createdAt)}</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <a className="font-semibold text-teal-d hover:underline" dir="ltr" href={`https://wa.me/${a.phone.replace(/\D/g, "").replace(/^0/, "964")}`} target="_blank" rel="noreferrer">WhatsApp {a.phone}</a>
                      {a.email && <a className="font-semibold text-teal-d hover:underline" dir="ltr" href={`mailto:${a.email}`}>{a.email}</a>}
                      {a.link && <a className="font-semibold text-teal-d hover:underline" dir="ltr" href={a.link} target="_blank" rel="noreferrer nofollow">{t("Portfolio")}</a>}
                    </div>
                    <p dir="auto" className="whitespace-pre-line text-ink-2">{a.about}</p>
                    <form action={setApplicationStatus} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={a.id} />
                      <select name="status" className="input w-36 py-1.5" defaultValue={a.status} aria-label={t("Status")}>
                        {APPLICATION_STATUSES.map((v) => <option key={v} value={v}>{t(APPLICATION_STATUS[v].label)}</option>)}
                      </select>
                      <input name="note" className="input w-56 flex-1 py-1.5" defaultValue={a.note ?? ""} placeholder={t("Note (optional)")} aria-label={t("Note (optional)")} />
                      <Submit className="btn-ghost btn-sm">{t("Save")}</Submit>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <div className="grid content-start gap-5">
          <section className="card" id="openings">
            <div className="card-title">{t("Open roles")}</div>
            {!openings.length && <p className="text-sm text-ink-2">{t("No roles posted. The careers page still takes open applications.")}</p>}
            <ul className="divide-y divide-line">
              {openings.map((o) => (
                <li key={o.id} className={`py-3 text-sm ${o.active ? "" : "opacity-60"}`}>
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1"><b>{o.titleEn}</b> <span className="text-ink-2">· {t(JOB_KIND_LABEL[o.kind] ?? o.kind)} · {t("{n} applied", { n: o._count.applications })}</span></div>
                    {!o.active && <span className="pill bg-line text-ink-2">{t("Hidden")}</span>}
                    <form action={toggleOpening} className="ms-auto"><input type="hidden" name="id" value={o.id} /><button className="text-xs font-bold text-orange-d hover:underline">{o.active ? t("Hide") : t("Show")}</button></form>
                  </div>
                  <details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-teal-d">{t("Edit")}</summary><div className="mt-2">{form(o)}</div></details>
                </li>
              ))}
            </ul>
          </section>
          <section className="card">
            <div className="card-title">{t("Post a new role")}</div>
            {form()}
          </section>
        </div>
      </div>
    </>
  );
}
