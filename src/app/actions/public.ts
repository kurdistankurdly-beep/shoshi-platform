"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { msg, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getDict } from "@/lib/i18n";
import { quoteRange, QUOTE_SERVICES } from "@/lib/quote";
import type { FormState } from "./auth";
import { allow, clientIp } from "@/lib/ratelimit";
import { referrerFromCookie } from "@/lib/referral";
import { slotOpen } from "@/lib/booking";

const Schema = z.object({
  name: z.string().min(2),
  phone: z.string().min(6),
  service: z.string(),
  qty: z.coerce.number().min(1).max(50),
  extras: z.string().optional(),
});

/** Public quote form: creates a lead in the sales pipeline and alerts managers. */
export async function requestQuote(_: FormState, form: FormData): Promise<FormState> {
  const p = Schema.safeParse(Object.fromEntries(form));
  const e = (await getDict()).t.errs;
  if (!p.success) return { error: e.quote };
  if (!allow(`quote:${await clientIp()}`, 5, 60 * 60_000)) return { error: e.quoteLimit };
  const extras = (p.data.extras ?? "").split(",").filter(Boolean);
  const r = quoteRange(p.data.service, p.data.qty, extras);
  const svc = QUOTE_SERVICES.find((s) => s.key === p.data.service);
  const ref = await referrerFromCookie(p.data.phone);
  await db.lead.create({
    data: {
      name: p.data.name, phone: p.data.phone, side: r.side, service: `${svc?.label.en ?? p.data.service} × ${p.data.qty}${extras.length ? ` + ${extras.join(", ")}` : ""}`,
      valueUsd: Math.round((r.low + r.high) / 2), stage: "NEW", source: ref ? `Referral · ${ref.company}` : "Website quote", note: `Estimate $${r.low}–$${r.high}`, nextAt: new Date(), referrerId: ref?.id,
    },
  });
  await notifyRoles(["OWNER", "MANAGER"], msg(k("New quote request from {name}"), { name: p.data.name }), "/admin/strategy", p.data.phone);
  return { ok: "sent" };
}

const ContactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.union([z.literal(""), z.email()]).optional(),
  side: z.enum(["PRODUCTION", "DEV", "BOTH"]).default("BOTH"),
  message: z.string().trim().min(5).max(2000),
  website: z.string().optional(), // honeypot: real people leave it empty
});

/** Contact form: becomes a lead so nothing gets lost in an inbox. */
export async function sendContact(_: FormState, form: FormData): Promise<FormState> {
  const p = ContactSchema.safeParse(Object.fromEntries(form));
  const e = (await getDict()).t.errs;
  if (!p.success) return { error: e.contact };
  if (p.data.website) return { ok: "sent" };
  if (!allow(`contact:${await clientIp()}`, 5, 60 * 60_000)) return { error: e.contactLimit };
  const ref = await referrerFromCookie(p.data.phone);
  await db.lead.create({
    data: {
      name: p.data.name, phone: p.data.phone, email: p.data.email || null, side: p.data.side,
      stage: "NEW", source: ref ? `Referral · ${ref.company}` : "Website contact", nextAt: new Date(), referrerId: ref?.id, note: p.data.message.slice(0, 1000), service: p.data.side === "BOTH" ? "Not sure yet" : null,
    },
  });
  await notifyRoles(["OWNER", "MANAGER"], msg(k("New message from {name}"), { name: p.data.name }), "/admin/strategy", p.data.message.slice(0, 120));
  return { ok: "sent" };
}

const BookSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(30),
  side: z.enum(["PRODUCTION", "DEV", "BOTH"]).default("BOTH"),
  about: z.string().trim().max(500).optional(),
  day: z.string(),
  time: z.string(),
  website: z.string().optional(), // honeypot
});

/** Free call booked on /book: a lead with the call time, one booking per slot. */
export async function bookCall(_: FormState, form: FormData): Promise<FormState> {
  const b = (await getDict()).t.book;
  const p = BookSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: b.bad };
  if (p.data.website) return { ok: "sent" };
  const at = slotOpen(p.data.day, p.data.time, new Date());
  if (!at) return { error: b.taken };
  if (!allow(`book:${await clientIp()}`, 3, 60 * 60_000)) return { error: b.limit };
  if (await db.lead.findUnique({ where: { callAt: at }, select: { id: true } })) return { error: b.taken };
  const ref = await referrerFromCookie(p.data.phone);
  const when = `${p.data.day} ${p.data.time}`;
  try {
    await db.lead.create({
      data: {
        name: p.data.name, phone: p.data.phone, side: p.data.side, stage: "NEW", callAt: at, nextAt: at,
        source: ref ? `Referral · ${ref.company}` : "Website booking", referrerId: ref?.id, service: p.data.side === "BOTH" ? "Not sure yet" : null,
        note: `Free call booked for ${when} (Erbil time).${p.data.about ? `\n${p.data.about}` : ""}`,
      },
    });
  } catch {
    return { error: b.taken }; // two people pressed at the same moment: the unique index keeps one
  }
  await notifyRoles(["OWNER", "MANAGER"], msg(k("{name} booked a call for {when}"), { name: p.data.name, when }), "/admin/strategy", p.data.phone);
  return { ok: at.toISOString() };
}
