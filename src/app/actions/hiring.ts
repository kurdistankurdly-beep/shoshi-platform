"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { msg, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getDict } from "@/lib/i18n";
import { allow, clientIp } from "@/lib/ratelimit";
import { logActivity } from "@/lib/activity";
import { APPLICATION_STATUSES, JOB_KINDS } from "@/lib/hiring";
import type { FormState } from "./auth";

const s = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
const refresh = () => ["/careers", "/admin/team/hiring", "/admin/team"].forEach((p) => revalidatePath(p));

const ApplySchema = z.object({
  openingId: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.union([z.literal(""), z.email()]).optional(),
  link: z.union([z.literal(""), z.url().max(300)]).optional(),
  about: z.string().trim().min(10).max(2000),
  website: z.string().optional(), // honeypot
});

/** Public careers form. Lands in the back office hiring list and tells the owner and managers. */
export async function applyJob(_: FormState, form: FormData): Promise<FormState> {
  const p = ApplySchema.safeParse(Object.fromEntries(form));
  const j = (await getDict()).t.jobs;
  if (!p.success) return { error: j.err };
  if (p.data.website) return { ok: "sent" };
  if (!allow(`apply:${await clientIp()}`, 3, 60 * 60_000)) return { error: j.limit };
  const opening = p.data.openingId ? await db.opening.findFirst({ where: { id: p.data.openingId, active: true } }) : null;
  await db.jobApplication.create({
    data: { openingId: opening?.id ?? null, name: p.data.name, phone: p.data.phone, email: p.data.email || null, link: p.data.link || null, about: p.data.about },
  });
  await notifyRoles(["OWNER", "MANAGER"], opening ? msg(k("{name} applied for {role}"), { name: p.data.name, role: opening.titleEn }) : msg(k("{name} sent an open job application"), { name: p.data.name }), "/admin/team/hiring", p.data.about.slice(0, 120));
  refresh();
  return { ok: "sent" };
}

/** Add or edit an open role. Titles in three languages; English is required. */
export async function saveOpening(form: FormData) {
  const me = await requireAdmin();
  const id = s(form, "id");
  const side = (["PRODUCTION", "DEV", "BOTH"] as const).find((x) => x === s(form, "side")) ?? "PRODUCTION";
  const kind = (JOB_KINDS as readonly string[]).includes(s(form, "kind")) ? s(form, "kind") : "FULL";
  const opt = (key: string) => s(form, key).slice(0, 1500) || null;
  const titleEn = s(form, "titleEn").slice(0, 120);
  if (!titleEn) return;
  const data = { side, kind, titleEn, titleKu: opt("titleKu"), titleAr: opt("titleAr"), descEn: opt("descEn"), descKu: opt("descKu"), descAr: opt("descAr") };
  if (id) await db.opening.update({ where: { id }, data });
  else {
    await db.opening.create({ data });
    await logActivity(me.id, k("Posted a job: {title}"), { title: titleEn }, "/admin/team/hiring");
  }
  refresh();
}

export async function toggleOpening(form: FormData) {
  await requireAdmin();
  const x = await db.opening.findUnique({ where: { id: s(form, "id") } });
  if (!x) return;
  await db.opening.update({ where: { id: x.id }, data: { active: !x.active } });
  refresh();
}

export async function setApplicationStatus(form: FormData) {
  const me = await requireAdmin();
  const status = (APPLICATION_STATUSES as readonly string[]).includes(s(form, "status")) ? (s(form, "status") as (typeof APPLICATION_STATUSES)[number]) : null;
  if (!status) return;
  const x = await db.jobApplication.update({ where: { id: s(form, "id") }, data: { status, note: s(form, "note").slice(0, 500) || undefined } });
  if (status === "HIRED") await logActivity(me.id, k("Hired {name}"), { name: x.name }, "/admin/team/hiring");
  refresh();
}
