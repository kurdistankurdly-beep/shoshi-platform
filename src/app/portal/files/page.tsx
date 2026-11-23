import { FileInput } from "@/components/app/FileInput";
import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead, Empty } from "@/components/app/Shell";
import { Submit } from "@/components/app/Submit";
import { uploadClientFile } from "@/app/actions/portal";
import { bytes, dayFull } from "@/lib/format";

export default async function Files() {
  const user = await requireClient();
  const files = await db.fileAsset.findMany({
    where: { OR: [{ clientId: user.client.id }, { project: { clientId: user.client.id } }] },
    include: { project: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHead title="Files" sub="Everything we delivered, your uploads and your Studio edits.">
        <form action={uploadClientFile} className="flex items-center gap-2">
          <FileInput name="files" multiple className="max-w-56 text-sm" aria-label="Upload files" />
          <Submit pending="Uploading…">Upload</Submit>
        </form>
      </PageHead>
      {files.length === 0 ? <Empty>No files yet.</Empty> : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {files.map((f) => (
            <div key={f.id} className="card p-3">
              <a href={`/files/${f.id}`} target="_blank" className="mb-2 grid aspect-square place-items-center overflow-hidden rounded-xl bg-panel">
                {f.mime.startsWith("image") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/files/${f.id}`} alt={f.name} className="h-full w-full object-cover" loading="lazy" />
                ) : f.mime.startsWith("video") ? (
                  <video src={`/files/${f.id}#t=1`} className="h-full w-full object-cover" muted preload="metadata" />
                ) : (
                  <span className="text-xs font-bold uppercase text-ink-2">{f.name.split(".").pop()}</span>
                )}
              </a>
              <p className="truncate text-sm font-bold" title={f.name}>{f.name}</p>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2"><span className="pill-k">{f.kind}</span>{bytes(f.size)} · {dayFull(f.createdAt)}</p>
              {f.project && <p className="truncate text-xs text-ink-2">{f.project.title}</p>}
              <a href={`/files/${f.id}?download=1`} className="mt-2 inline-block text-xs font-bold text-orange">Download</a>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
