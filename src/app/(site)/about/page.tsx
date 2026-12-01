import { pageMeta } from "@/lib/og";
import Link from "next/link";
import { SHOW_WORK } from "@/lib/site-flags";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { ROLE_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("About us", "Shoshi is a production and development team in Erbil, Kurdistan: video, montage, design, websites, apps and systems.");

const COLORS = ["bg-teal", "bg-orange", "bg-yellow"];

export default async function About() {
  const { t } = await getDict();
  const m = t.more;
  const [team, projects, clients] = await Promise.all([
    db.user.findMany({ where: { showOnSite: true, active: true, role: { not: "CLIENT" } }, orderBy: { createdAt: "asc" } }),
    db.project.count({ where: { status: "DELIVERED" } }),
    db.client.count(),
  ]);
  const portfolio = await db.portfolioItem.count();
  const stats: [number, string][] = [[projects + portfolio, m.statProjects], [clients, m.statClients], [team.length, m.statTeam]];
  return (
    <>
      <section className="hero-out grid items-center gap-8 py-10 md:grid-cols-[1.2fr_1fr]" data-parallax style={{ "--px": ".1" } as React.CSSProperties}>
        <div>
          <span className="h-anim h-down pill-o">{m.aboutKick}</span>
          <h1 className="h-anim mt-3 text-[clamp(38px,6vw,66px)] font-black leading-[1.03] tracking-tight text-teal" style={{ "--dl": ".08s" } as React.CSSProperties}>{m.aboutTitle}</h1>
          <span className="ph-bar mt-4 block h-1.5 w-24 rounded-full" aria-hidden />
          <p className="h-anim mt-4 max-w-xl text-lg text-ink-2" style={{ "--dl": ".22s" } as React.CSSProperties}>{m.aboutP}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {stats.map(([n, l], i) => (
            <div key={l} style={{ "--d": `${0.2 + i * 0.12}s`, "--lift": ["var(--color-teal)", "var(--color-orange)", "var(--color-yellow)"][i] } as React.CSSProperties} className={`reveal lift rounded-3xl border-[3px] bg-white p-4 text-center ${["border-teal", "border-orange", "border-yellow"][i]}`}>
              <div className="num text-4xl font-black"><span data-count={n} suppressHydrationWarning>{n}</span>+</div>
              <div className="text-xs font-semibold text-ink-2">{l}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        {m.values.map(([h, p], i) => (
          <div key={h} style={{ "--d": `${i * 0.1}s` } as React.CSSProperties} className="reveal lift card rounded-3xl p-6">
            <span className={`mb-3 block h-2 w-12 rounded-full ${COLORS[i]}`} />
            <h2 className="text-lg font-extrabold">{h}</h2>
            <p className="mt-1 text-ink-2">{p}</p>
          </div>
        ))}
      </section>

      <h2 className="sec-h reveal mb-6 mt-14 text-3xl font-black">{m.team}</h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
        {team.map((p, i) => (
          <div key={p.id} style={{ "--d": `${(i % 3) * 0.08}s`, "--lift": ["var(--color-teal)", "var(--color-orange)", "var(--color-yellow)"][i % 3] } as React.CSSProperties} className="reveal lift group card flex gap-4 rounded-3xl p-5">
            <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-black text-white ${COLORS[i % 3]}`} aria-hidden>{p.name.slice(0, 1)}</div>
            <div>
              <b className="text-lg">{p.name}</b>
              <div className="text-sm font-semibold text-orange-d">{p.jobTitle ?? ROLE_LABEL[p.role]}</div>
              {p.bio && <p className="mt-1 text-sm text-ink-2">{p.bio}</p>}
            </div>
          </div>
        ))}
      </div>

      {SHOW_WORK && (
        <div className="mt-12 flex flex-wrap justify-center gap-3">
          <Link href="/work" className="btn-k">{t.nav.work}</Link>
          <Link href="/contact" className="btn-o">{m.contactUs}</Link>
        </div>
      )}
    </>
  );
}
