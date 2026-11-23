import "server-only";
import { db } from "./db";

/**
 * Owner's record of who changed money, prices, pay or logins.
 * `key` is English with {placeholders}; it is translated when shown, so the owner reads it in their own language.
 * Values named in `tr` are labels (status, role, method) that get translated too.
 */
export async function logActivity(userId: string, key: string, vars: Record<string, string | number> = {}, href?: string, tr?: string[]) {
  await db.activity.create({ data: { userId, key, vars, href, tr: tr ?? [] } });
}
