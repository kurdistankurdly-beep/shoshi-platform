import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

// Serves an uploaded file to its client or to Shoshi staff. ?download=1 forces a download.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new NextResponse("Not logged in", { status: 401 });
  const { id } = await params;
  const file = await db.fileAsset.findUnique({ where: { id }, include: { project: { select: { clientId: true } } } });
  if (!file) return new NextResponse("Not found", { status: 404 });
  if (user.role === "CLIENT") {
    const cid = user.client?.id;
    if (!cid || (file.clientId !== cid && file.project?.clientId !== cid)) return new NextResponse("Not allowed", { status: 403 });
  }
  try {
    const { data } = await readUpload(file.path);
    const dl = new URL(req.url).searchParams.has("download");
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(data.length),
        "Content-Disposition": `${dl ? "attachment" : "inline"}; filename="${encodeURIComponent(file.name)}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new NextResponse("File missing on disk", { status: 410 });
  }
}
