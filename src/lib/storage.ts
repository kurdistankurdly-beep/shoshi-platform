import "server-only";
import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Local disk storage. Swap this file for S3 / Cloudflare R2 in production.
const ROOT = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");

export async function saveUpload(file: File) {
  const ext = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 10);
  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}${ext}`;
  const full = path.join(ROOT, key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(await file.arrayBuffer()));
  return key;
}

export async function readUpload(key: string) {
  const full = path.join(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("bad path");
  const info = await stat(full);
  return { data: await readFile(full), size: info.size };
}
