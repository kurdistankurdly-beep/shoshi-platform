"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPassword, hashPassword, requireUser } from "@/lib/auth";
import { allow } from "@/lib/ratelimit";
import type { FormState } from "./auth";
import { getAdminT } from "@/lib/admin-i18n";
import { k } from "@/lib/admin-dict";

const Profile = z.object({
  name: z.string().trim().min(2, k("Write your name.")).max(80),
  phone: z.string().trim().max(30).optional(),
  jobTitle: z.string().trim().max(60).optional(),
  bio: z.string().trim().max(300).optional(),
});

/** Anyone can edit their own name and phone. Staff can also edit the title and bio shown on the team page. */
export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const p = Profile.safeParse(Object.fromEntries(form));
  const { t } = await getAdminT();
  if (!p.success) return { error: t(p.error.issues[0].message) };
  const staff = me.role !== "CLIENT";
  await db.user.update({
    where: { id: me.id },
    data: { name: p.data.name, phone: p.data.phone || null, ...(staff ? { jobTitle: p.data.jobTitle || null, bio: p.data.bio || null } : {}) },
  });
  revalidatePath("/", "layout");
  return { ok: t("Saved.") };
}

const Pw = z
  .object({ current: z.string().min(1, k("Write your current password.")), next: z.string().min(8, k("New password needs at least 8 characters.")), again: z.string() })
  .refine((d) => d.next === d.again, { message: k("The two new passwords are not the same.") });

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const { t } = await getAdminT();
  if (!allow(`pw:${me.id}`, 5, 15 * 60_000)) return { error: t("Too many tries. Wait 15 minutes.") };
  const p = Pw.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: t(p.error.issues[0].message) };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await checkPassword(p.data.current, user.passwordHash))) return { error: t("Current password is wrong.") };
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(p.data.next) } });
  return { ok: t("Password changed.") };
}
