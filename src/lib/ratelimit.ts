import "server-only";
import { headers } from "next/headers";

/* Simple in-memory limiter (per server process). Good enough for one server;
   swap for Redis if the app ever runs on several servers. */
const hits = new Map<string, number[]>();

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

/** Returns true when the action is allowed. `max` attempts per `windowMs` per key. */
export function allow(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

/** Clears a key, e.g. after a successful login. */
export function reset(key: string) {
  hits.delete(key);
}
