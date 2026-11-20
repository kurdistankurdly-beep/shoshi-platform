"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { quoteRange, QUOTE_SERVICES } from "@/lib/quote";
import type { FormState } from "./auth";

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
