"use client";
import { useRef, useState } from "react";

type F = { id: string; name: string; mime: string };
type C = { id: string; body: string; atSecond: number | null; x: number | null; y: number | null; fileId: string | null; author: string; mine: boolean; when: string };

export type PlayerText = { empty: string; pinHint: string; videoHint: string; download: string; noComments: string; commentAt: string; commentSpot: string; commentImage: string; send: string };
const EN: PlayerText = {
  empty: "Nothing to review yet. The team will upload the first version here.", pinHint: "Click to pin a comment to this moment",
  videoHint: "Click the bar, or pause the video, to comment on that exact second.", download: "Download", noComments: "No comments yet.",
  commentAt: "Comment at", commentSpot: "Comment on this spot", commentImage: "Write a comment (click the image to pin it)", send: "Send comment",
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Shows a project's video or image with comments pinned to a second or a spot. */
export function ReviewPlayer({ projectId, files, comments, action, text: tx = EN }: { projectId: string; files: F[]; comments: C[]; action: (f: FormData) => Promise<void>; text?: PlayerText }) {
  const media = files.filter((f) => f.mime.startsWith("video") || f.mime.startsWith("image"));
  const [fileId, setFileId] = useState(media[0]?.id);
  const file = media.find((f) => f.id === fileId);
  const video = useRef<HTMLVideoElement>(null);
  const [dur, setDur] = useState(0);
  const [t, setT] = useState(0);
  const [pin, setPin] = useState<{ at?: number; x?: number; y?: number } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const list = comments.filter((c) => !c.fileId || c.fileId === fileId);
  const isVideo = file?.mime.startsWith("video");

  const seek = (s: number) => { if (video.current) { video.current.currentTime = s; video.current.pause(); } };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div>
        {media.length > 1 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {media.map((f) => <button key={f.id} onClick={() => { setFileId(f.id); setPin(null); }} className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${f.id === fileId ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>{f.name}</button>)}
          </div>
        )}
        {!file ? (
          <div className="grid aspect-video place-items-center rounded-xl bg-ink text-sm text-[#9aa6ad]">{tx.empty}</div>
        ) : isVideo ? (
          <>
            <video
              ref={video}
              src={`/files/${file.id}`}
              controls
              playsInline
              className="max-h-[520px] w-full rounded-xl bg-black"
              onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
              onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
            />
            <div
              dir="ltr"
              className="relative mt-3 h-8 cursor-pointer rounded-lg bg-grid"
              title={tx.pinHint}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (dur || 1);
                seek(s); setPin({ at: s }); formRef.current?.querySelector("textarea")?.focus();
              }}
            >
              <div className="absolute inset-y-0 w-[3px] bg-ink" style={{ left: `${dur ? (t / dur) * 100 : 0}%` }} />
              {list.filter((c) => c.atSecond != null).map((c) => (
                <span key={c.id} className="absolute -top-1 h-10 w-3 -translate-x-1/2 rounded bg-orange" style={{ left: `${dur ? ((c.atSecond as number) / dur) * 100 : 0}%` }} />
              ))}
              {pin?.at != null && <span className="absolute -top-1 h-10 w-3 -translate-x-1/2 rounded bg-teal" style={{ left: `${dur ? (pin.at / dur) * 100 : 0}%` }} />}
            </div>
            <p className="mt-1 text-xs text-ink-2">{tx.videoHint}</p>
          </>
        ) : (
          <div
            className="relative cursor-crosshair overflow-hidden rounded-xl bg-ink"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setPin({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
              formRef.current?.querySelector("textarea")?.focus();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/files/${file.id}`} alt={file.name} className="mx-auto max-h-[560px]" />
            {list.filter((c) => c.x != null).map((c, i) => (
              <span key={c.id} className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-orange text-xs font-bold text-white" style={{ left: `${(c.x as number) * 100}%`, top: `${(c.y as number) * 100}%` }}>{i + 1}</span>
            ))}
            {pin?.x != null && <span className="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-teal" style={{ left: `${pin.x * 100}%`, top: `${(pin.y as number) * 100}%` }} />}
          </div>
        )}
        {file && <a href={`/files/${file.id}?download=1`} className="btn-k btn-sm mt-3">{tx.download}</a>}
      </div>
      <div className="flex flex-col">
        <div className="max-h-[420px] space-y-2 overflow-y-auto">
          {list.length === 0 && <p className="text-sm text-ink-2">{tx.noComments}</p>}
          {list.map((c, i) => (
            <div key={c.id} className={`rounded-lg p-2.5 text-sm ${c.mine ? "bg-teal-l" : "bg-panel"}`}>
              <div className="mb-0.5 flex items-center gap-2 text-xs text-ink-2">
                {c.atSecond != null && <button onClick={() => seek(c.atSecond as number)} className="font-bold text-orange-d">{fmt(c.atSecond)}</button>}
                {c.x != null && <span className="font-bold text-orange-d">Pin {list.filter((k) => k.x != null).indexOf(c) + 1}</span>}
                <b className="text-ink">{c.author}</b> · {c.when}
              </div>
              {c.body}
              <span className="sr-only">comment {i + 1}</span>
            </div>
          ))}
        </div>
        <form
          ref={formRef}
          action={async (fd) => { await action(fd); formRef.current?.reset(); setPin(null); }}
          className="mt-3"
        >
          <input type="hidden" name="projectId" value={projectId} />
          <input type="hidden" name="fileId" value={fileId ?? ""} />
          <input type="hidden" name="atSecond" value={pin?.at ?? (isVideo && t > 0 ? t : "")} />
          <input type="hidden" name="x" value={pin?.x ?? ""} />
          <input type="hidden" name="y" value={pin?.y ?? ""} />
          <textarea name="body" required className="input min-h-20" placeholder={isVideo ? `${tx.commentAt} ${fmt(pin?.at ?? t)}` : pin ? tx.commentSpot : tx.commentImage} />
          <button className="btn-d btn-sm mt-2">{tx.send}</button>
        </form>
      </div>
    </div>
  );
}
