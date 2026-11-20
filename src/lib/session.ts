// Session token helpers. Edge-safe (used by middleware), no database access here.
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";

export const SESSION_COOKIE = "shoshi_session";
export const STAFF_ROLES: Role[] = ["OWNER", "MANAGER", "VIDEOGRAPHER", "EDITOR", "DESIGNER", "DEVELOPER"];
export const ADMIN_ROLES: Role[] = ["OWNER", "MANAGER"];

export type SessionPayload = { uid: string; role: Role; name: string };

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret === "change-me") throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());
}

export async function readSession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { uid: String(payload.uid), role: payload.role as Role, name: String(payload.name) };
  } catch {
    return null;
  }
}
