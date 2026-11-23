import { db } from "@/lib/db";
import { getDict, pick, sideName } from "@/lib/i18n";
import { ApplyForm } from "./ApplyForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Careers", description: "Join Shoshi in Erbil: videographers, editors, designers and developers. See open roles and apply online." };

export default async function Careers({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const picked = (await searchParams).role ?? "";
  const { t, locale } = await getDict();
  const j = t.jobs;
  const openings = await db.opening.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  const kind = (x: string) => (x === "PART" ? j.part : x === "FREELANCE" ? j.freelance : j.full);
  return (
    <div className="py-10">
      <section className="max-w-2xl">
        <span className="pill pill-o">{j.kick}</span>
        <h1 className="mt-3 text-5xl font-black leading-tight text-teal">{j.title}</h1>
        <p className="mt-4 text-lg text-ink-2">{j.sub}</p>
        <ul className="mt-5 grid gap-2">
          {j.why.map((w) => <li key={w} className="flex items-start gap-2 font-semibold"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange" />{w}</li>)}
        </ul>
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <section aria-labelledby="open-roles">
          <h2 id="open-roles" className="mb-4 text-2xl font-black">{j.open}</h2>
          {!openings.length ? <p className="card text-ink-2">{j.none}</p> : (
            <ul className="grid gap-3" id="openings">
              {openings.map((o) => {
                const desc = pick(o, "desc", locale);
                return (
                  <li key={o.id} className="card">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-black">{pick(o, "title", locale)}</h3>
                      <span className={o.side === "DEV" ? "pill-o" : "pill-t"}>{sideName(t, o.side)}</span>
                      <span className="pill-y">{kind(o.kind)}</span>
                    </div>
                    {desc && <p className="mt-2 whitespace-pre-line text-ink-2">{desc}</p>}
                    <a href={`?role=${o.id}#apply`} className="mt-3 inline-block font-bold text-orange-d hover:underline">{j.apply} {locale === "en" ? "→" : "←"}</a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section id="apply" aria-labelledby="apply-title" className="scroll-mt-24">
          <h2 id="apply-title" className="mb-4 text-2xl font-black">{j.formTitle}</h2>
          <ApplyForm j={j} picked={picked} roles={openings.map((o) => ({ id: o.id, title: pick(o, "title", locale) }))} />
        </section>
      </div>
    </div>
  );
}
