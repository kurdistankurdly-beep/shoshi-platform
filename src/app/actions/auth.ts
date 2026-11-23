"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPassword, endSession, hashPassword, startSession } from "@/lib/auth";
import { allow, clientIp, reset } from "@/lib/ratelimit";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  const ip = await clientIp();
  if (!allow(`login:${ip}`, 20, 15 * 60_000) || !allow(`login:${email}`, 8, 15 * 60_000)) {
    return { error: "Too many tries. Wait 15 minutes and try again." };
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await checkPassword(password, user.passwordHash))) {
    return { error: "Email or password is wrong." };
  }
  reset(`login:${email}`);
  await startSession(user);
  const home = user.role === "CLIENT" ? "/portal" : "/admin";
  const safeNext = next.startsWith(user.role === "CLIENT" ? "/portal" : "/admin") ? next : home;
  redirect(safeNext);
}

const RegisterSchema = z.object({
  name: z.string().min(2, "Write your name."),
  company: z.string().min(2, "Write your company or brand name."),
  phone: z.string().min(6, "Write a phone or WhatsApp number."),
  email: z.email("Write a valid email."),
  password: z.string().min(8, "Password needs at least 8 characters."),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!allow(`register:${await clientIp()}`, 5, 60 * 60_000)) return { error: "Too many sign-ups from this network. Try again later." };
  const email = d.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) return { error: "This email already has an account. Log in instead." };
  const user = await db.user.create({
    data: {
      email, name: d.name, phone: d.phone, role: "CLIENT", passwordHash: await hashPassword(d.password),
      client: { create: { company: d.company, contact: d.name, phone: d.phone, email } },
    },
  });
  // Tell managers a new client joined.
  const managers = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] } } });
  await db.notification.createMany({ data: managers.map((m) => ({ userId: m.id, title: `New client signed up: ${d.company}`, href: "/admin/clients" })) });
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
}
