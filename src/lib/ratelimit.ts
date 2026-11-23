import "server-only";
import { headers } from "next/headers";
import { createLimiter } from "./limiter";

/* In-memory limiter (per server process). Good enough for one server;
   swap for Redis if the app ever runs on several servers. */
const limiter = createLimiter();
export const allow = limiter.allow;
export const reset = limiter.reset;

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}
