import { FileInput } from "@/components/app/FileInput";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { ReviewPlayer } from "@/components/app/ReviewPlayer";
import { Submit } from "@/components/app/Submit";
import { addComment, approveProject, requestChanges, uploadClientFile } from "@/app/actions/portal";
import { SIDE_LABEL } from "@/lib/constants";
import { bytes, dateTime, day, usd } from "@/lib/format";

export default async function ClientProject({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClient();
  const { id } = await params;
  const p = await db.project.findFirst({
    where: { id, clientId: user.client.id },
    include: {
      files: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      invoices: true,
      manager: true,
      tasks: { where: { status: "DONE" }, select: { id: true } },
    },
  });
  if (!p) notFound();
  const shared = p.files.filter((f) => f.kind !== "reference" || f.uploaderId === user.id);
  return (
    <>
      <PageHead title={p.title} sub={<>{p.code} · {SIDE_LABEL[p.side]} · Due {day(p.dueDate)}{p.manager && <> · Your contact: {p.manager.name}</>}</>}>
        {p.status === "REVIEW" && <span className="pill-o">Waiting for your review</span>}
        {p.status === "DELIVERED" && <span className="pill-g">Delivered</span>}
      </PageHead>
      <div className="card mb-5"><Stages side={p.side} stage={p.stage} /></div>
      <div className="card mb-5">
        <div className="card-title">Review</div>
        <ReviewPlayer
          projectId={p.id}
          files={shared.filter((f) => f.kind !== "reference")}
          comments={p.comments.map((c) => ({ id: c.id, body: c.body, atSecond: c.atSecond, x: c.x, y: c.y, fileId: c.fileId, author: c.author.id === user.id ? "You" : c.author.name, mine: c.author.id === user.id, when: dateTime(c.createdAt) }))}
          action={addComment}
        />
        {p.status === "REVIEW" && (
          <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-line pt-4">
            <form action={approveProject}><input type="hidden" name="projectId" value={p.id} /><Submit className="btn-t">Approve and finish</Submit></form>
            <form action={requestChanges} className="flex flex-1 flex-wrap gap-2">
              <input type="hidden" name="projectId" value={p.id} />
              <input name="note" className="input min-w-52 flex-1" placeholder="What should we change?" />
              <Submit className="btn-k">Ask for changes</Submit>
            </form>
          </div>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card">
          <div className="card-title">Brief</div>
          <p className="whitespace-pre-line text-sm text-ink-2">{p.brief || "The team will add the brief here."}</p>
        </div>
        <div className="card">
          <div className="card-title">Files</div>
          <ul className="space-y-1 text-sm">
            {shared.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2">
                <a href={`/files/${f.id}`} target="_blank" className="font-semibold text-teal-d hover:underline">{f.name}</a>
                <span className="flex items-center gap-2 text-xs text-ink-2">{f.approved && <span className="pill-g">Approved</span>}<span className="pill-k">{f.kind}</span>{bytes(f.size)}</span>
              </li>
            ))}
          </ul>
          <form action={uploadClientFile} className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="projectId" value={p.id} />
            <FileInput name="files" multiple aria-label="Upload reference files" />
            <Submit className="btn-k btn-sm" pending="Uploading…">Upload references</Submit>
          </form>
          {p.invoices.length > 0 && (
            <p className="mt-4 text-sm text-ink-2">Invoices: {p.invoices.map((i) => `${i.number} ${usd(i.totalUsd)} (${i.status.toLowerCase()})`).join(", ")}</p>
          )}
        </div>
      </div>
    </>
  );
}
