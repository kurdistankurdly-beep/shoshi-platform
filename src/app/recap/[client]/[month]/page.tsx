import { notFound, redirect } from "next/navigation";
import { currentUser, ADMIN_ROLES } from "@/lib/auth";
import { usd } from "@/lib/format";
import { getPortalDict, dateIn } from "@/lib/portal-i18n";
import { clientRecap, parseMonth } from "@/lib/recap";
import { periodOf } from "@/lib/money";
import { STAGES } from "@/lib/constants";
import { PrintButton } from "@/app/invoice/[id]/PrintButton";

export const metadata = { title: "Monthly recap", robots: { index: false } };

/* A one-page summary for the client: what we made for them this month and what comes next. Printable. */
export default async function Recap({ params }: { params: Promise<{ client: string; month: string }> }) {
  const viewer = await currentUser();
  if (!viewer) redirect("/login");
  const { client: clientId, month } = await params;
  const pm = parseMonth(month);
  if (!pm) notFound();
  const staff = ADMIN_ROLES.includes(viewer.role);
  if (!staff && viewer.client?.id !== clientId) notFound();
  const r = await clientRecap(clientId, pm.y, pm.m0);
  if (!r.client) notFound();
  const { p, locale, dir } = await getPortalDict();
  const R = p.recap;
  const monthName = dateIn(locale, r.from, { month: "long", year: "numeric" });
  const prev = periodOf(new Date(pm.y, pm.m0 - 1, 1)), next = periodOf(new Date(pm.y, pm.m0 + 1, 1));
  const thisMonth = periodOf(new Date());
  const [prevA, nextA] = dir === "rtl" ? ["→", "←"] : ["←", "→"];
  const stats: [string, string, string][] = [
    [String(r.posts.length), R.posts, "bg-teal"],
    [String(r.shoots), R.shoots, "bg-orange"],
    [String(r.files), R.files, "bg-yellow"],
    [String(r.hours), R.hours, "bg-ink"],
  ];
  return (
    <div dir={dir} className="min-h-screen bg-panel py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[190mm] flex-wrap items-center justify-between gap-2 px-4 print:hidden">
        <a href={staff ? `/admin/clients/${clientId}` : "/portal"} className="btn-ghost btn-sm">{prevA} {R.back}</a>
        <div className="flex items-center gap-2">
          <a href={`/recap/${clientId}/${prev}`} className="btn-ghost btn-sm" aria-label={R.prev}>{prevA}</a>
          <b>{monthName}</b>
          {month < thisMonth && <a href={`/recap/${clientId}/${next}`} className="btn-ghost btn-sm" aria-label={R.nextMonth}>{nextA}</a>}
        </div>
        <PrintButton label={R.print} />
      </div>
      <article className="relative mx-auto max-w-[190mm] overflow-hidden bg-white p-[12mm] shadow-xl print:shadow-none" id="recap">
        <i className="absolute inset-y-0 start-0 w-2 bg-teal" /><i className="absolute inset-y-0 end-0 w-2 bg-orange" />
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black leading-tight">{R.title}</h1>
            <p className="mt-1 text-ink-2">{R.sub.replace("{company}", r.client.company).replace("{month}", monthName)}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-color.png" alt="Shoshi" className="h-12" />
        </header>

        <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([n, l, c]) => (
            <div key={l} className="relative overflow-hidden rounded-2xl border border-line p-4">
              <i className={`absolute inset-x-0 top-0 h-1.5 ${c}`} />
              <div className="num text-3xl font-black">{n}</div>
              <div className="text-sm text-ink-2">{l}</div>
            </div>
          ))}
        </section>

        {r.posts.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 text-lg font-black">{R.published}</h2>
            <ul className="grid gap-1 text-sm sm:grid-cols-2">
              {r.posts.map((x) => (
                <li key={x.id} className="flex gap-2"><span className="num w-16 shrink-0 text-ink-2">{dateIn(locale, x.date)}</span><span dir="auto">{x.title}</span><span className="text-xs capitalize text-ink-2">· {x.platform}</span></li>
              ))}
            </ul>
          </section>
        )}

        {r.projects.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 text-lg font-black">{R.projects}</h2>
            <ul className="divide-y divide-line text-sm">
              {r.projects.map((x) => {
                const labels = p.stages[x.side] ?? STAGES[x.side];
                const last = x.stage >= labels.length - 1 || x.status === "DELIVERED";
                return (
                  <li key={x.id} className="flex items-center justify-between gap-3 py-2">
                    <b dir="auto">{x.title}</b>
                    <span className={last ? "pill-g" : "pill-t"}>{labels[Math.min(x.stage, labels.length - 1)]}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-ink p-5 text-white">
            <h2 className="font-black text-yellow">{R.next}</h2>
            {r.nextPosts || r.nextShoots ? (
              <ul className="mt-2 grid gap-1 text-sm">
                {r.nextPosts > 0 && <li>{R.nextPosts.replace("{n}", String(r.nextPosts))}</li>}
                {r.nextShoots > 0 && <li>{R.nextShoots.replace("{n}", String(r.nextShoots))}</li>}
              </ul>
            ) : <p className="mt-2 text-sm text-[#cfd6da]">{R.none}</p>}
          </div>
          <div className="rounded-2xl border border-line p-5 text-sm">
            <div className="flex justify-between"><span className="text-ink-2">{R.paid}</span><b className="num" dir="ltr">{usd(r.paid)}</b></div>
            <div className="mt-2 flex justify-between"><span className="text-ink-2">{R.points}</span><b className="num">{r.client.points}</b></div>
          </div>
        </section>
        <p className="mt-8 text-xs text-ink-2">{R.thanks}</p>
      </article>
    </div>
  );
}
