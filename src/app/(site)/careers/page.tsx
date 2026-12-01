import { pageMeta } from "@/lib/og";
import { db } from "@/lib/db";
import { getDict, pick, sideName } from "@/lib/i18n";
import { ApplyForm } from "./ApplyForm";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("Careers", "Join Shoshi in Erbil: videographers, editors, designers and developers. See open roles and apply online.");

export default async function Careers({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const picked = (await searchParams).role ?? "";
  const { t, locale } = await getDict();
  const j = t.jobs;
  const openings = await db.opening.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  const kind = (x: string) => (x === "PART" ? j.part : x === "FREELANCE" ? j.freelance : j.full);
  return (
    <div className="py-10">
      <section className="hero-out max-w-2xl" data-parallax style={{ "--px": ".1" } as React.CSSProperties}><div>
        <span className="h-anim h-down pill-o">{j.kick}</span>
        <h1 className="h-anim mt-3 text-[clamp(38px,6vw,66px)] font-black leading-[1.03] tracking-tight text-teal" style={{ "--dl": ".08s" } as React.CSSProperties}>{j.title}</h1>
        <span className="ph-bar mt-4 block h-1.5 w-24 rounded-full" aria-hidden />
        <p className="h-anim mt-4 text-lg text-ink-2" style={{ "--dl": ".22s" } as React.CSSProperties}>{j.sub}</p>
        <ul className="mt-5 grid gap-2">
          {j.why.map((w, i) => <li key={w} style={{ "--i": i } as React.CSSProperties} className="gets-in flex items-start gap-2 font-semibold"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange" />{w}</li>)}
        </ul>
      </div></section>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <section aria-labelledby="open-roles">
          <h2 id="open-roles" className="sec-h reveal mb-5 text-2xl font-black">{j.open}</h2>
          {!openings.length ? <p className="card text-ink-2">{j.none}</p> : (
            <ul className="grid gap-3" id="openings">
              {openings.map((o, i) => {
                const desc = pick(o, "desc", locale);
                return (
                  <li key={o.id} style={{ "--d": `${i * 0.08}s` } as React.CSSProperties} className="reveal lift card">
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
          <h2 id="apply-title" className="sec-h reveal mb-5 text-2xl font-black">{j.formTitle}</h2>
          <ApplyForm j={j} picked={picked} roles={openings.map((o) => ({ id: o.id, title: pick(o, "title", locale) }))} />
        </section>
      </div>
    </div>
  );
}
