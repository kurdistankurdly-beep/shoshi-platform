import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser, ADMIN_ROLES } from "@/lib/auth";
import { readUpload, uploadSize } from "@/lib/storage";

// Types that are safe to show inside the browser. Everything else is downloaded.
const INLINE = /^(image\/(png|jpe?g|gif|webp|avif|heic)|video\/[\w.+-]+|audio\/[\w.+-]+|application\/pdf)$/i;
const CHUNK = 4 * 1024 * 1024;

// Serves an uploaded file to its client or to Shoshi staff. ?download=1 forces a download.
// Supports Range requests so videos can seek (iPhone Safari needs this).
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new NextResponse("Not logged in", { status: 401 });
  const { id } = await params;
  const file = await db.fileAsset.findUnique({ where: { id }, include: { project: { select: { clientId: true } } } });
  if (!file) return new NextResponse("Not found", { status: 404 });
  // Receipts are money papers: only the owner and managers.
  if (file.kind === "receipt" && !ADMIN_ROLES.includes(user.role)) return new NextResponse("Not allowed", { status: 403 });
  if (user.role === "CLIENT") {
    const cid = user.client?.id;
    if (!cid || file.kind === "internal" || (file.clientId !== cid && file.project?.clientId !== cid)) return new NextResponse("Not allowed", { status: 403 });
  }
  try {
    const safe = INLINE.test(file.mime);
    const dl = !safe || new URL(req.url).searchParams.has("download");
    const headers: Record<string, string> = {
      "Content-Type": safe ? file.mime : "application/octet-stream",
      "Content-Disposition": `${dl ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "private, max-age=3600",
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'",
    };
    const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
    if (range) {
      const size = await uploadSize(file.path);
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      let end = range[1] && range[2] ? Number(range[2]) : start + CHUNK - 1;
      end = Math.min(end, size - 1);
      if (start >= size || start > end) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      const { data } = await readUpload(file.path, start, end);
      return new NextResponse(new Uint8Array(data), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(data.length) } });
    }
    const { data } = await readUpload(file.path);
    return new NextResponse(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
  } catch {
    return new NextResponse("File missing on disk", { status: 410 });
  }
}
