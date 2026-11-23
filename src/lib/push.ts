import "server-only";
import webpush from "web-push";
import { db } from "./db";

/* Phone and desktop notifications (Web Push). Off until VAPID keys are set: run `npm run vapid` and put them in .env. */
const PUBLIC = process.env.VAPID_PUBLIC_KEY ?? "";
const PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";
export const pushPublicKey = PUBLIC && PRIVATE ? PUBLIC : "";
let ready = false;

function setup() {
  if (ready || !pushPublicKey) return !!pushPublicKey;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || `mailto:${process.env.SHOSHI_EMAIL || "hello@shoshi.iq"}`, PUBLIC, PRIVATE);
  ready = true;
  return true;
}

/** Sends one message per person to every device they turned notifications on for. Dead devices are forgotten. */
export async function pushTo(items: { userId: string; title: string; body?: string; href?: string }[]) {
  if (!items.length || !setup()) return;
  const subs = await db.pushSub.findMany({ where: { userId: { in: items.map((i) => i.userId) } } });
  await Promise.all(
    subs.map(async (s) => {
      const m = items.find((i) => i.userId === s.userId)!;
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: m.title, body: m.body ?? "", url: m.href ?? "/" }), { TTL: 24 * 3600 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.pushSub.deleteMany({ where: { id: s.id } });
      }
    }),
  );
}
