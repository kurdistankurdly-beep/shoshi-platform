import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { SESSION_COOKIE, readSession, signSession, STAFF_ROLES, ADMIN_ROLES } from "./session";

export { STAFF_ROLES, ADMIN_ROLES };

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export async function checkPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function startSession(user: { id: string; role: Role; name: string }) {
  const token = await signSession({ uid: user.id, role: user.role, name: user.name });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession() {
  return readSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Loads the signed-in user, or null. */
export async function currentUser() {
  const s = await getSession();
  if (!s) return null;
  const user = await db.user.findUnique({ where: { id: s.uid }, include: { client: true } });
  if (!user || !user.active) return null;
  return user;
}

/** Requires a signed-in user, optionally with one of the given roles. */
export async function requireUser(roles?: Role[]) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect(user.role === "CLIENT" ? "/portal" : "/admin");
  return user;
}

export const requireStaff = () => requireUser(STAFF_ROLES);
export const requireAdmin = () => requireUser(ADMIN_ROLES);
export async function requireClient() {
  const user = await requireUser(["CLIENT"]);
  if (!user.client) redirect("/login");
  return user as typeof user & { client: NonNullable<typeof user.client> };
}
