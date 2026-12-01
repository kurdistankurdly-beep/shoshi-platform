import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { FileInput } from "@/components/app/FileInput";
import { copyContentMonth, deleteContentPost, saveContentPost, setPostStatus } from "@/app/actions/admin";
import { PLATFORMS, POST_FORMATS, POST_STATUS_LABEL, POST_STATUS_PILL } from "@/lib/constants";
import type { PostStatus } from "@prisma/client";
import { getAdminT } from "@/lib/admin-i18n";
import { allowance } from "@/lib/allowance";
import { AllowanceBars } from "@/components/app/AllowanceBars";

export const metadata = { title: "Content plan" };
const STATUSES = Object.keys(POST_STATUS_LABEL) as PostStatus[];
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default async function Content({ searchParams }: { searchParams: Promise<{ client?: string; m?: string }> }) {
  const me = await requireStaff();
  const L = await getAdminT();
  const { t } = L;
  const [prevA, nextA] = L.dir === "rtl" ? ["→", "←"] : ["←", "→"];
  if (!ADMIN_ROLES.includes(me.role) && me.role !== "DESIGNER" && me.role !== "EDITOR") redirect("/admin");
  const sp = await searchParams;
  const clients = await db.client.findMany({ orderBy: { company: "asc" }, include: { _count: { select: { contentPosts: true } } } });
  const client = clients.find((c) => c.id === sp.client) ?? clients.find((c) => c._count.contentPosts > 0) ?? clients[0];
  if (!client) return <Empty>{t("Add a client first.")}</Empty>;
  const now = new Date();
  const [y, m] = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m!.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0, 23, 59, 59);
  const [posts, staff, subs] = await Promise.all([
    db.contentPost.findMany({ where: { clientId: client.id, date: { gte: first, lte: last } }, include: { assignee: true }, orderBy: { date: "asc" } }),
    db.user.findMany({ where: { active: true, role: { in: ["DESIGNER", "EDITOR", "VIDEOGRAPHER", "MANAGER"] } }, orderBy: { name: "asc" } }),
    db.subscription.findMany({ where: { clientId: client.id, active: true }, include: { package: true } }),
  ]);
  const usage = allowance(subs.map((s) => s.package), posts);
  const files = await db.fileAsset.findMany({ where: { id: { in: posts.map((p) => p.fileId).filter(Boolean) as string[] } } });
  const fileOf = (id: string | null) => files.find((f) => f.id === id);
  const mm = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const href = (over: Record<string, string>) => `?${new URLSearchParams({ client: client.id, m: mm(first), ...over })}`;
  const count = (s: PostStatus) => posts.filter((p) => p.status === s).length;
  const doneShare = posts.length ? Math.round(((count("APPROVED") + count("PUBLISHED")) / posts.length) * 100) : 0;

  return (
    <>
      <PageHead title={t("Content plan")} sub={t("Plan each monthly client's posts, make them, get the client's OK, publish.")}>
        <form className="flex gap-2">
          <input type="hidden" name="m" value={mm(first)} />
          <select name="client" defaultValue={client.id} className="input py-1.5" aria-label={t("Client")}>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company}{c._count.contentPosts ? ` (${c._count.contentPosts})` : ""}</option>)}
          </select>
          <button className="btn-k btn-sm">{t("Open")}</button>
        </form>
      </PageHead>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={href({ m: mm(new Date(y, m - 2, 1)) })} className="btn-ghost btn-sm" aria-label={t("Previous month")}>{prevA}</Link>
        <h2 className="min-w-44 text-center text-xl font-black">{L.month(first)}</h2>
        <Link href={href({ m: mm(new Date(y, m, 1)) })} className="btn-ghost btn-sm" aria-label={t("Next month")}>{nextA}</Link>
        <div className="ms-auto flex flex-wrap gap-1.5">
          {STATUSES.map((s) => <span key={s} className={POST_STATUS_PILL[s]}>{t(POST_STATUS_LABEL[s])} {count(s)}</span>)}
        </div>
      </div>
      {usage.length > 0 && (
        <div className="card mb-4 max-w-xl">
          <div className="card-title">{t("Planned against the package")} <span className="text-xs font-semibold text-ink-2">{subs.map((x) => x.package.nameEn).join(" + ")}</span></div>
          <AllowanceBars rows={usage} label={{ reels: t("Reels"), designs: t("Designs"), of: t("{a} of {b}"), full: t("All used"), over: t("Extra") }} />
        </div>
      )}
      <div className="bar mb-5" title={t("{p}% approved or published", { p: doneShare })}><i style={{ width: `${doneShare}%` }} /></div>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-3">
          {!posts.length && <Empty>{t("No posts planned for this month yet. Add one, or copy last month's plan.")}</Empty>}
          {posts.map((p) => {
            const f = fileOf(p.fileId);
            return (
              <article key={p.id} className={`card flex gap-4 ${p.status === "IN_DESIGN" && p.clientNote ? "border-bad" : ""}`}>
                <div className="w-14 shrink-0 text-center">
                  <div className="text-xs font-bold uppercase text-ink-2">{L.weekday(p.date)}</div>
                  <div className="num text-2xl font-black">{p.date.getDate()}</div>
                  <div className="num text-[11px] text-ink-2">{L.time(p.date)}</div>
                </div>
                {f && (f.mime.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/files/${f.id}`} alt="" className="h-20 w-16 shrink-0 rounded-xl object-cover" />
                ) : f.mime.startsWith("video/") ? (
                  <video src={`/files/${f.id}`} className="h-20 w-16 shrink-0 rounded-xl bg-ink object-cover" muted preload="metadata" />
                ) : null)}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={POST_STATUS_PILL[p.status]}>{t(POST_STATUS_LABEL[p.status])}</span>
                    <span className="pill-k capitalize">{p.platform}</span>
                    <span className="pill-k capitalize">{t(p.format)}</span>
                    {p.assignee && <span className="text-xs font-semibold text-ink-2">· {p.assignee.name}</span>}
                  </div>
                  <h3 className="mt-1 font-extrabold">{p.title}</h3>
                  {p.caption && <p className="line-clamp-2 text-sm text-ink-2">{p.caption}</p>}
                  {p.clientNote && <p className={`mt-1 rounded-lg px-2 py-1 text-sm ${p.status === "IN_DESIGN" ? "bg-bad-l text-bad" : "bg-good-l text-good"}`}>{t("Client: {note}", { note: p.clientNote })}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <form action={setPostStatus} className="flex gap-1">
                      <input type="hidden" name="id" value={p.id} />
                      <select name="status" defaultValue={p.status} className="input px-2 py-1 text-xs" aria-label={t("Status")}>
                        {STATUSES.map((s) => <option key={s} value={s}>{t(POST_STATUS_LABEL[s])}</option>)}
                      </select>
                      <Submit className="btn-k btn-sm">{t("Set")}</Submit>
                    </form>
                    <details className="text-sm">
                      <summary className="cursor-pointer font-semibold text-teal-d">{t("Edit")}</summary>
                      <PostForm clientId={client.id} staff={staff} post={{ ...p, date: local(p.date) }} />
                      <form action={deleteContentPost} className="mt-1"><input type="hidden" name="id" value={p.id} /><button data-confirm="" className="text-xs text-ink-2 hover:text-bad">{t("Delete post")}</button></form>
                    </details>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <aside className="space-y-4 self-start">
          <div className="card">
            <div className="card-title">{t("Add a post")}</div>
            <PostForm clientId={client.id} staff={staff} post={{ date: local(new Date(Math.max(first.getTime(), now.getTime()))) }} />
          </div>
          <form action={copyContentMonth} className="card">
            <input type="hidden" name="clientId" value={client.id} />
            <input type="hidden" name="month" value={mm(first)} />
            <div className="card-title">{t("Repeat last month")}</div>
            <p className="mb-3 text-sm text-ink-2">{t("Copies last month's posts into this month as “Planned”, on the same days.")}</p>
            <Submit className="btn-ghost btn-sm">{t("Copy plan")}</Submit>
          </form>
        </aside>
      </div>
    </>
  );
}

type PF = { id?: string; date: string; platform?: string; format?: string; title?: string; caption?: string | null; assigneeId?: string | null };
async function PostForm({ clientId, staff, post }: { clientId: string; staff: { id: string; name: string }[]; post: PF }) {
  const { t } = await getAdminT();
  return (
    <form action={saveContentPost} className="mt-2 grid gap-2">
      {post.id ? <input type="hidden" name="id" value={post.id} /> : <input type="hidden" name="clientId" value={clientId} />}
      <input name="title" defaultValue={post.title} className="input" placeholder={t("What is the post about?")} aria-label={t("Title")} required />
      <div className="grid grid-cols-2 gap-2">
        <input name="date" type="datetime-local" defaultValue={post.date} className="input" aria-label={t("Date and time")} required />
        <select name="assigneeId" defaultValue={post.assigneeId ?? ""} className="input" aria-label={t("Made by")}>
          <option value="">{t("Who makes it?")}</option>
          {staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select name="platform" defaultValue={post.platform ?? "instagram"} className="input capitalize" aria-label={t("Platform")}>{PLATFORMS.map((x) => <option key={x}>{x}</option>)}</select>
        <select name="format" defaultValue={post.format ?? "reel"} className="input capitalize" aria-label={t("Format")}>{POST_FORMATS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
      </div>
      <textarea name="caption" defaultValue={post.caption ?? ""} className="input min-h-16" placeholder={t("Caption (optional)")} aria-label={t("Caption")} />
      <label className="text-xs font-semibold text-ink-2">{t("Design or video for the client to check")} <FileInput name="file" accept="image/*,video/*" /></label>
      <Submit className="btn-o btn-sm justify-self-start">{post.id ? t("Save") : t("Add post")}</Submit>
    </form>
  );
}
