"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { quoteRange, QUOTE_SERVICES } from "@/lib/quote";
import type { FormState } from "./auth";
import { allow, clientIp } from "@/lib/ratelimit";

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
  if (!p.success) return { error: "Please write your name and phone number." };
  if (!allow(`quote:${await clientIp()}`, 5, 60 * 60_000)) return { error: "We already got your request. We will call you soon." };
  const extras = (p.data.extras ?? "").split(",").filter(Boolean);
  const r = quoteRange(p.data.service, p.data.qty, extras);
  const svc = QUOTE_SERVICES.find((s) => s.key === p.data.service);
  await db.lead.create({
    data: {
      name: p.data.name, phone: p.data.phone, side: r.side, service: `${svc?.label.en ?? p.data.service} × ${p.data.qty}${extras.length ? ` + ${extras.join(", ")}` : ""}`,
      valueUsd: Math.round((r.low + r.high) / 2), stage: "NEW", source: "Website quote", note: `Estimate $${r.low}–$${r.high}`,
    },
  });
  const managers = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] } } });
  await db.notification.createMany({ data: managers.map((m) => ({ userId: m.id, title: `New quote request from ${p.data.name}`, body: p.data.phone, href: "/admin/strategy" })) });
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
  if (!p.success) return { error: "Please write your name, phone and a short message." };
  if (p.data.website) return { ok: "sent" };
  if (!allow(`contact:${await clientIp()}`, 5, 60 * 60_000)) return { error: "Too many messages. Please call or WhatsApp us." };
  await db.lead.create({
    data: {
      name: p.data.name, phone: p.data.phone, email: p.data.email || null, side: p.data.side,
      stage: "NEW", source: "Website contact", note: p.data.message.slice(0, 1000), service: p.data.side === "BOTH" ? "Not sure yet" : null,
    },
  });
  const managers = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] }, active: true } });
  await db.notification.createMany({ data: managers.map((m) => ({ userId: m.id, title: `New message from ${p.data.name}`, body: p.data.message.slice(0, 120), href: "/admin/strategy" })) });
  return { ok: "sent" };
}
