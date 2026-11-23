"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";

const Sub = z.object({ endpoint: z.url().max(2000), keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }) });

/** Remembers this browser or phone so notifications reach it. */
export async function savePush(json: string) {
  const user = await currentUser();
  if (!user) return false;
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { return false; }
  const p = Sub.safeParse(raw);
  if (!p.success || !p.data.endpoint.startsWith("https://")) return false;
  const { endpoint, keys } = p.data;
  await db.pushSub.upsert({
    where: { endpoint },
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, userId: user.id },
    update: { p256dh: keys.p256dh, auth: keys.auth, userId: user.id },
  });
  return true;
}

export async function removePush(endpoint: string) {
  const user = await currentUser();
  if (!user) return;
  await db.pushSub.deleteMany({ where: { endpoint, userId: user.id } });
}
