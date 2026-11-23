"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPassword, endSession, hashPassword, startSession, currentUser } from "@/lib/auth";
import { allow, clientIp, reset } from "@/lib/ratelimit";
import { msg, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getAdminT } from "@/lib/admin-i18n";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  const ip = await clientIp();
  const { t } = await getAdminT();
  if (!allow(`login:${ip}`, 20, 15 * 60_000) || !allow(`login:${email}`, 8, 15 * 60_000)) {
    return { error: t("Too many tries. Wait 15 minutes and try again.") };
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await checkPassword(password, user.passwordHash))) {
    return { error: t("Email or password is wrong.") };
  }
  reset(`login:${email}`);
  await startSession(user);
  // On a new phone or computer, open in the language this person chose before.
  const jar = await cookies();
  if (!jar.get("lang") && user.lang !== "en") jar.set("lang", user.lang, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  const home = user.role === "CLIENT" ? "/portal" : "/admin";
  const safeNext = next.startsWith(user.role === "CLIENT" ? "/portal" : "/admin") ? next : home;
  redirect(safeNext);
}

const RegisterSchema = z.object({
  name: z.string().min(2, k("Write your name.")),
  company: z.string().min(2, k("Write your company or brand name.")),
  phone: z.string().min(6, k("Write a phone or WhatsApp number.")),
  email: z.email(k("Write a valid email.")),
  password: z.string().min(8, k("Password needs at least 8 characters.")),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(form));
  const { t, locale } = await getAdminT();
  if (!parsed.success) return { error: t(parsed.error.issues[0].message) };
  const d = parsed.data;
  if (!allow(`register:${await clientIp()}`, 5, 60 * 60_000)) return { error: t("Too many sign-ups from this network. Try again later.") };
  const email = d.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) return { error: t("This email already has an account. Log in instead.") };
  const user = await db.user.create({
    data: {
      email, name: d.name, phone: d.phone, role: "CLIENT", passwordHash: await hashPassword(d.password), lang: locale,
      client: { create: { company: d.company, contact: d.name, phone: d.phone, email } },
    },
  });
  // Tell managers a new client joined.
  await notifyRoles(["OWNER", "MANAGER"], msg(k("New client signed up: {company}"), { company: d.company }), "/admin/clients");
  await startSession(user);
  redirect("/portal");
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function setLang(lang: string) {
  if (!["en", "ku", "ar"].includes(lang)) return;
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  // Remember it on the account, so notifications arrive in this language too.
  const me = await currentUser();
  if (me && me.lang !== lang) await db.user.update({ where: { id: me.id }, data: { lang } });
}
