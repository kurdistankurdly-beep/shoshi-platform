import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { getAdminT } from "@/lib/admin-i18n";

export const metadata = { title: "Activity log" };
const PAGE = 100;

export default async function Activity({ searchParams }: { searchParams: Promise<{ who?: string; before?: string }> }) {
  await requireUser(["OWNER"]);
  const { who, before } = await searchParams;
  const { t, longDay, time } = await getAdminT();
  const where: Prisma.ActivityWhereInput = {
    ...(who ? { userId: who } : {}),
    ...(before && !Number.isNaN(Date.parse(before)) ? { createdAt: { lt: new Date(before) } } : {}),
  };
  const [rows, people] = await Promise.all([
    db.activity.findMany({ where, orderBy: { createdAt: "desc" }, take: PAGE + 1, include: { user: { select: { name: true } } } }),
    db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const more = rows.length > PAGE;
  const list = rows.slice(0, PAGE);
  const days = new Map<string, typeof list>();
  for (const r of list) {
    const d = longDay(r.createdAt);
    days.set(d, [...(days.get(d) ?? []), r]);
  }
  const text = (r: (typeof list)[number]) => {
    const vars = { ...(r.vars as Record<string, string | number>) };
    for (const k of r.tr) if (vars[k] != null) vars[k] = t(String(vars[k]));
    return t(r.key, vars);
  };
  const q = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ who, ...extra }).filter(([, v]) => v) as [string, string][]);
    return `/admin/activity${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHead title={t("Activity log")} sub={t("Who changed money, prices, pay and logins. Only you can see this page.")} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/activity" className={!who ? "btn-k btn-sm" : "btn-ghost btn-sm"}>{t("Everyone")}</Link>
        {people.map((p) => (
          <Link key={p.id} href={q({ who: p.id })} className={who === p.id ? "btn-k btn-sm" : "btn-ghost btn-sm"}>{p.name}</Link>
        ))}
      </div>
      {!list.length && <div className="card text-ink-2">{t("Nothing recorded yet.")}</div>}
      <div className="grid gap-4">
        {[...days].map(([day, items]) => (
          <section key={day} className="card">
            <h2 className="card-title">{day}</h2>
            <ul className="divide-y divide-line">
              {items.map((r) => (
                <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-sm">
                  <span className="num w-12 shrink-0 text-ink-2">{time(r.createdAt)}</span>
                  <b className="shrink-0">{r.user?.name ?? (r.key.startsWith("Morning run") ? t("Automatic") : t("Someone removed"))}</b>
                  {r.href ? <Link href={r.href} className="min-w-0 flex-1 hover:underline">{text(r)}</Link> : <span className="min-w-0 flex-1">{text(r)}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {more && (
        <div className="mt-4 text-center">
          <Link href={q({ before: list[list.length - 1].createdAt.toISOString() })} className="btn-o btn-sm">{t("Show older")}</Link>
        </div>
      )}
    </>
  );
}
