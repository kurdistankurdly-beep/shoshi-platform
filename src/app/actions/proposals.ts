"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { msg, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getAdminT } from "@/lib/admin-i18n";
import { logActivity } from "@/lib/activity";
import { usd } from "@/lib/format";
import { allow, clientIp } from "@/lib/ratelimit";
import { rewardReferral } from "@/lib/referral";
import { nextOfferNumber, offerState, readOfferLines } from "@/lib/proposals";
import type { FormState } from "./auth";

const s = (f: FormData, key: string) => String(f.get(key) ?? "").trim();

/** Owner or manager makes a price offer for a lead. It gets a private link to send on WhatsApp. */
export async function createProposal(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const { t } = await getAdminT();
  const lead = await db.lead.findUnique({ where: { id: s(form, "leadId") } });
  if (!lead) return { error: t("Not found") };
  const { items, totalUsd } = readOfferLines((key) => s(form, key));
  if (!items.length) return { error: t("Add at least one line with a price.") };
  const days = Math.min(90, Math.max(1, Number(s(form, "days")) || 14));
  const now = new Date();
  const number = nextOfferNumber((await db.proposal.findMany({ select: { number: true } })).map((p) => p.number));
  await db.proposal.create({
    data: {
      number, token: randomBytes(12).toString("base64url"), leadId: lead.id, clientName: s(form, "clientName").slice(0, 120) || lead.company || lead.name,
      items, totalUsd, note: s(form, "note").slice(0, 1000) || null, validUntil: new Date(now.getFullYear(), now.getMonth(), now.getDate() + days),
    },
  });
  // Sending a price offer moves a new lead to "quote sent", with a follow-up in 3 days.
  if (lead.stage === "NEW") await db.lead.update({ where: { id: lead.id }, data: { stage: "QUOTE_SENT", nextAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 10) } });
  await db.lead.update({ where: { id: lead.id }, data: { valueUsd: totalUsd } });
  await logActivity(me.id, k("Made price offer {number} for {name} ({amount})"), { number, name: lead.name, amount: usd(totalUsd) }, `/admin/strategy/offer/${lead.id}`);
  revalidatePath(`/admin/strategy/offer/${lead.id}`);
  revalidatePath("/admin/strategy");
  return { ok: number };
}

/** The client accepts the offer from its link (no login). The lead is won and the team is told. */
export async function acceptProposal(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getAdminT();
  if (!allow(`offer:${await clientIp()}`, 10, 60 * 60_000)) return { error: t("Too many tries. Please wait a little and try again.") };
  const p = await db.proposal.findUnique({ where: { token: s(form, "token") }, include: { lead: true } });
  if (!p) return { error: t("Not found") };
  const name = s(form, "name").slice(0, 80);
  if (name.length < 2) return { error: t("Please write your name.") };
  const st = offerState(p, new Date());
  if (st === "accepted") return { ok: "done" };
  if (st === "expired") return { error: t("This offer has ended. Please ask us for a new one.") };
  await db.proposal.update({ where: { id: p.id }, data: { acceptedAt: new Date(), acceptedBy: name } });
  if (p.lead && p.lead.stage !== "WON") {
    await db.lead.update({ where: { id: p.lead.id }, data: { stage: "WON", nextAt: null } });
    await rewardReferral(p.lead.id);
  }
  await notifyRoles(["OWNER", "MANAGER"], msg(k("{name} accepted price offer {number} ({amount})"), { name: `${name} · ${p.clientName}`, number: p.number, amount: usd(p.totalUsd) }), p.leadId ? `/admin/strategy/offer/${p.leadId}` : "/admin/strategy");
  return { ok: "done" };
}

/** Removes an offer that was made by mistake (not once accepted). */
export async function deleteProposal(form: FormData) {
  await requireAdmin();
  const p = await db.proposal.findUnique({ where: { id: s(form, "id") } });
  if (!p || p.acceptedAt) return;
  await db.proposal.delete({ where: { id: p.id } });
  revalidatePath(`/admin/strategy/offer/${p.leadId}`);
  redirect(`/admin/strategy/offer/${p.leadId}`);
}
