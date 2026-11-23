import { FileInput } from "@/components/app/FileInput";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { ReviewPlayer } from "@/components/app/ReviewPlayer";
import { Submit } from "@/components/app/Submit";
import { addComment, approveProject, requestChanges, submitReview, uploadClientFile } from "@/app/actions/portal";
import { bytes, usd } from "@/lib/format";
import { dateIn, getPortalDict } from "@/lib/portal-i18n";

export default async function ClientProject({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClient();
  const { p: t, locale } = await getPortalDict();
  const x = t.project;
  const { id } = await params;
  const p = await db.project.findFirst({
    where: { id, clientId: user.client.id },
    include: {
      files: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      invoices: true,
      manager: true,
      tasks: { where: { status: "DONE" }, select: { id: true } },
      review: true,
    },
  });
  if (!p) notFound();
  const shared = p.files.filter((f) => f.kind !== "internal" && (f.kind !== "reference" || f.uploaderId === user.id));
  return (
    <>
      <PageHead title={p.title} sub={<>{p.code} · {t.side[p.side]} · {t.home.due} {dateIn(locale, p.dueDate)}{p.manager && <> · {x.contact}: {p.manager.name}</>}</>}>
        {p.status === "REVIEW" && <span className="pill-o">{x.waitingReview}</span>}
        {p.status === "DELIVERED" && <span className="pill-g">{t.home.delivered}</span>}
      </PageHead>
      <div className="card mb-5"><Stages side={p.side} stage={p.stage} labels={t.stages[p.side]} /></div>
      <div className="card mb-5">
        <div className="card-title">{x.review}</div>
        <ReviewPlayer
          projectId={p.id}
          files={shared.filter((f) => f.kind !== "reference")}
          comments={p.comments.map((c) => ({ id: c.id, body: c.body, atSecond: c.atSecond, x: c.x, y: c.y, fileId: c.fileId, author: c.author.id === user.id ? t.player.you : c.author.name, mine: c.author.id === user.id, when: dateIn(locale, c.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) }))}
          action={addComment}
          text={t.player}
        />
        {p.status === "REVIEW" && (
          <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-line pt-4">
            <form action={approveProject}><input type="hidden" name="projectId" value={p.id} /><Submit className="btn-t">{x.approve}</Submit></form>
            <form action={requestChanges} className="flex flex-1 flex-wrap gap-2">
              <input type="hidden" name="projectId" value={p.id} />
              <input name="note" className="input min-w-52 flex-1" placeholder={x.whatChange} aria-label={x.whatChange} />
              <Submit className="btn-k">{x.askChanges}</Submit>
            </form>
          </div>
        )}
      </div>
      {p.status === "DELIVERED" && (
        <div className="card mb-5 border-yellow bg-yellow-l/40">
          <div className="card-title">{t.rate.title}</div>
          {p.review ? (
            <p className="text-sm"><span className="me-2 text-lg tracking-widest text-yellow">{"★".repeat(p.review.rating)}</span><b>{t.rate.thanks}</b> {p.review.approved ? t.rate.live : t.rate.pending}</p>
          ) : (
            <form action={submitReview} className="grid gap-3">
              <input type="hidden" name="projectId" value={p.id} />
              <p className="text-sm text-ink-2">{t.rate.sub}</p>
              <label><span className="label">{t.rate.stars}</span>
                <select name="rating" defaultValue="5" className="input w-auto text-lg tracking-widest text-[#c99a0a]" dir="ltr">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}{"☆".repeat(5 - n)}</option>)}
                </select>
              </label>
              <label><span className="label">{t.rate.text}</span><textarea name="text" className="input min-h-20" placeholder={t.rate.textPh} required minLength={3} maxLength={600} /></label>
              <label><span className="label">{t.rate.name}</span><input name="name" className="input" defaultValue={`${user.name}, ${user.client.company}`} maxLength={80} /></label>
              <div><Submit className="btn-o btn-sm">{t.rate.send}</Submit></div>
            </form>
          )}
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card">
          <div className="card-title">{x.brief}</div>
          <p className="whitespace-pre-line text-sm text-ink-2">{p.brief || x.briefEmpty}</p>
        </div>
        <div className="card">
          <div className="card-title">{x.files}</div>
          <ul className="space-y-1 text-sm">
            {shared.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2">
                <a href={`/files/${f.id}`} target="_blank" className="font-semibold text-teal-d hover:underline">{f.name}</a>
                <span className="flex items-center gap-2 text-xs text-ink-2">{f.approved && <span className="pill-g">{x.approved}</span>}<span className="pill-k">{t.files.kind[f.kind] ?? f.kind}</span>{bytes(f.size)}</span>
              </li>
            ))}
          </ul>
          <form action={uploadClientFile} className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="projectId" value={p.id} />
            <FileInput name="files" multiple aria-label={x.uploadRefs} />
            <Submit className="btn-k btn-sm" pending={x.uploading}>{x.uploadRefs}</Submit>
          </form>
          {p.invoices.length > 0 && (
            <p className="mt-4 text-sm text-ink-2">{x.invoices}: {p.invoices.map((i) => `${i.number} ${usd(i.totalUsd)} (${t.invoices.st[i.status]})`).join(", ")}</p>
          )}
        </div>
      </div>
    </>
  );
}
