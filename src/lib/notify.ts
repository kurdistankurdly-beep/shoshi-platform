import "server-only";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { ADMIN_AR, ADMIN_KU, translate, type Vars } from "./admin-dict";
import { pushTo } from "./push";

/**
 * A notification text. Plain strings are sent as they are (for what people wrote themselves).
 * A message is written in English with {placeholders} and is translated for each person into the
 * language saved on their account. Values named in `tr` are labels that get translated too.
 */
export type Msg = string | { key: string; vars?: Record<string, string | number | Date>; tr?: string[] };
export const msg = (key: string, vars?: Record<string, string | number | Date>, tr?: string[]): Msg => ({ key, vars, tr });

export function renderMsg(m: Msg, lang: string) {
  if (typeof m === "string") return m;
  const dict = lang === "ku" ? ADMIN_KU : lang === "ar" ? ADMIN_AR : null;
  const tag = lang === "ku" ? "ckb-IQ" : lang === "ar" ? "ar-IQ" : "en-GB";
  const vars: Vars = {};
  for (const [k, v] of Object.entries(m.vars ?? {})) {
    vars[k] = v instanceof Date
      ? v.toLocaleString(tag, { day: "numeric", month: "short", numberingSystem: "latn", ...(v.getHours() || v.getMinutes() ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : {}) })
      : m.tr?.includes(k) ? translate(dict, String(v)) : v;
  }
  return translate(dict, m.key, vars);
}

/** Sends an in-app notification, each in the person's own language. WhatsApp / Telegram delivery can be added here later. */
export async function notify(userIds: (string | null | undefined)[], title: Msg, href?: string, body?: Msg) {
  const ids = [...new Set(userIds.filter(Boolean) as string[])];
  if (!ids.length) return;
  const users = await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, lang: true } });
  const data = users.map((u) => ({ userId: u.id, title: renderMsg(title, u.lang), href, body: body === undefined ? undefined : renderMsg(body, u.lang) }));
  await db.notification.createMany({ data });
  // Also to their phones, if they turned that on. A failed push never stops the action.
  await pushTo(data).catch(() => {});
}

export async function notifyRoles(roles: Role[], title: Msg, href?: string, body?: Msg) {
  const users = await db.user.findMany({ where: { role: { in: roles }, active: true }, select: { id: true } });
  await notify(users.map((u) => u.id), title, href, body);
}

/** Staff on a project: its manager plus everyone with a task on it. */
export async function projectTeam(projectId: string) {
  const p = await db.project.findUnique({ where: { id: projectId }, select: { managerId: true, tasks: { select: { assigneeId: true } } } });
  return [p?.managerId, ...(p?.tasks.map((t) => t.assigneeId) ?? [])];
}
