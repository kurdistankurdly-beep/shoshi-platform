import Link from "next/link";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { approveAllPosts, reviewPost } from "@/app/actions/portal";
import { POST_STATUS_PILL } from "@/lib/constants";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";

export const metadata = { title: "Content calendar" };

export default async function ClientContent({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireClient();
  const { p: t, locale } = await getPortalDict();
  const x = t.content;
  const sp = await searchParams;
  const now = new Date();
  const [y, m] = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m!.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0, 23, 59, 59);
  const [waiting, posts] = await Promise.all([
    db.contentPost.findMany({ where: { clientId: me.client.id, status: "CLIENT_REVIEW" }, orderBy: { date: "asc" } }),
    db.contentPost.findMany({ where: { clientId: me.client.id, date: { gte: first, lte: last } }, orderBy: { date: "asc" } }),
  ]);
  const files = await db.fileAsset.findMany({ where: { id: { in: waiting.map((p) => p.fileId).filter(Boolean) as string[] } } });
  const mm = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const when = (d: Date) => dateIn(locale, d, { weekday: "short", day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <PageHead title={x.title} sub={x.sub} />

      {waiting.length > 0 && (
        <section className="mb-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black">{x.waiting} <span className="pill-y">{waiting.length}</span></h2>
            {waiting.length > 1 && <form action={approveAllPosts} id="approve-all"><button className="btn-o btn-sm">{x.approveAll.replace("{n}", String(waiting.length))}</button></form>}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {waiting.map((p) => {
              const f = files.find((x) => x.id === p.fileId);
              return (
                <article key={p.id} className="card border-yellow">
                  {f && (f.mime.startsWith("video/") ? (
                    <video src={`/files/${f.id}`} controls playsInline className="mb-3 max-h-96 w-full rounded-2xl bg-ink" />
                  ) : f.mime.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/files/${f.id}`} alt={p.title} className="mb-3 max-h-96 w-full rounded-2xl object-contain" />
                  ) : null)}
                  <div className="flex flex-wrap gap-1.5 text-xs"><span className="pill-k capitalize">{p.platform}</span><span className="pill-k capitalize">{p.format}</span><span className="font-semibold text-ink-2">{when(p.date)}</span></div>
                  <h3 className="mt-1 text-lg font-extrabold">{p.title}</h3>
                  {p.caption && <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{p.caption}</p>}
                  <form action={reviewPost} className="mt-3 grid gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <textarea name="note" className="input min-h-14" placeholder={x.notePh} aria-label={x.notePh} />
                    <div className="flex gap-2">
                      <button name="decision" value="approve" className="btn-o btn-sm">{x.approve}</button>
                      <button name="decision" value="change" className="btn-ghost btn-sm">{x.change}</button>
                    </div>
                  </form>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className="mb-3 flex items-center gap-2">
        <Link href={`?m=${mm(new Date(y, m - 2, 1))}`} className="btn-ghost btn-sm" aria-label="Previous month">←</Link>
        <h2 className="min-w-44 text-center text-xl font-black">{dateIn(locale, first, { month: "long", year: "numeric" })}</h2>
        <Link href={`?m=${mm(new Date(y, m, 1))}`} className="btn-ghost btn-sm" aria-label="Next month">→</Link>
      </div>
      {!posts.length ? (
        <Empty>{x.empty}</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>{x.date}</th><th>{x.post}</th><th>{x.where}</th><th>{x.status}</th></tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">{when(p.date)}</td>
                  <td><b>{p.title}</b>{p.clientNote && <span className="block text-xs text-ink-2">{x.yourNote}: {p.clientNote}</span>}</td>
                  <td className="capitalize">{p.platform} · {p.format}</td>
                  <td><span className={POST_STATUS_PILL[p.status]}>{x.st[p.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
