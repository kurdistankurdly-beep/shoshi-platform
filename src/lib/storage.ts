import "server-only";
import { mkdir, writeFile, open, stat } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Local disk storage. Swap this file for S3 / Cloudflare R2 in production.
const ROOT = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
export const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 50);
// Files that could run code in a browser or on a computer are refused.
const BLOCKED = new Set([".exe", ".bat", ".cmd", ".com", ".msi", ".sh", ".ps1", ".js", ".mjs", ".html", ".htm", ".xhtml", ".php", ".jar", ".scr", ".vbs", ".dll", ".apk"]);

export class UploadError extends Error {}

export async function saveUpload(file: File) {
  const ext = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 10);
  if (BLOCKED.has(ext)) throw new UploadError(`${file.name}: this file type is not allowed.`);
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new UploadError(`${file.name} is bigger than ${MAX_UPLOAD_MB} MB. Send a link instead.`);
  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}${ext}`;
  const full = path.join(ROOT, key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(await file.arrayBuffer()));
  return key;
}

function resolve(key: string) {
  const full = path.join(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("bad path");
  return full;
}

export async function uploadSize(key: string) {
  return (await stat(resolve(key))).size;
}

/** Reads a whole file, or a byte range (for video seeking on phones). */
export async function readUpload(key: string, start?: number, end?: number) {
  const full = resolve(key);
  const size = (await stat(full)).size;
  const from = start ?? 0;
  const to = Math.min(end ?? size - 1, size - 1);
  const len = Math.max(0, to - from + 1);
  const fh = await open(full, "r");
  try {
    const buf = Buffer.alloc(len);
    await fh.read(buf, 0, len, from);
    return { data: buf, size };
  } finally {
    await fh.close();
  }
}
