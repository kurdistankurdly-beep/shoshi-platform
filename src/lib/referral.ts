import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { msg, notify } from "./notify";
import { k } from "./admin-dict";

/** Points a client gets when a business they sent becomes a client (REFERRAL_POINTS in .env). 500 points = a free reel. */
export const referralPoints = () => Math.max(0, Number(process.env.REFERRAL_POINTS ?? 100) || 0);

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I/L, easy to read out loud

/** The client's share code, made the first time they open the invite page. */
export async function referralCode(clientId: string) {
  const c = await db.client.findUniqueOrThrow({ where: { id: clientId }, select: { refCode: true } });
  if (c.refCode) return c.refCode;
  for (let i = 0; i < 5; i++) {
    const code = Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");
    try {
      await db.client.update({ where: { id: clientId }, data: { refCode: code } });
      return code;
    } catch {
      /* code taken, try another */
    }
  }
  throw new Error("Could not make a referral code");
}

/** Which client sent this visitor (from the /r/CODE link), if any. A client cannot refer themselves (same phone). */
export async function referrerFromCookie(phone?: string) {
  const code = (await cookies()).get("ref")?.value?.toUpperCase();
  if (!code || !/^[A-Z0-9]{6}$/.test(code)) return null;
  const c = await db.client.findUnique({ where: { refCode: code }, select: { id: true, company: true, phone: true } });
  const digits = (x?: string | null) => (x ?? "").replace(/\D/g, "").slice(-9);
  if (!c || (phone && c.phone && digits(phone) === digits(c.phone))) return null;
  return c;
}

/** A referred lead became a client: thank the client who sent them, once. */
export async function rewardReferral(leadId: string) {
  const lead = await db.lead.findUnique({ where: { id: leadId }, include: { referrer: true } });
  if (!lead?.referrer || lead.rewardedAt) return;
  const points = referralPoints();
  await db.$transaction([
    db.lead.update({ where: { id: lead.id }, data: { rewardedAt: new Date() } }),
    db.client.update({ where: { id: lead.referrer.id }, data: { points: { increment: points } } }),
  ]);
  await notify([lead.referrer.userId], msg(k("{name} became a Shoshi client thanks to you. You got {n} points."), { name: lead.name, n: points }), "/portal/refer");
}
