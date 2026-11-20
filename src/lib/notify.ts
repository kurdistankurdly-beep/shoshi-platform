import "server-only";
import type { Role } from "@prisma/client";
import { db } from "./db";

/** Sends an in-app notification. WhatsApp / Telegram delivery can be added here later. */
export async function notify(userIds: (string | null | undefined)[], title: string, href?: string, body?: string) {
  const ids = [...new Set(userIds.filter(Boolean) as string[])];
  if (!ids.length) return;
  await db.notification.createMany({ data: ids.map((userId) => ({ userId, title, href, body })) });
}

export async function notifyRoles(roles: Role[], title: string, href?: string, body?: string) {
  const users = await db.user.findMany({ where: { role: { in: roles }, active: true }, select: { id: true } });
  await notify(users.map((u) => u.id), title, href, body);
}

/** Staff on a project: its manager plus everyone with a task on it. */
export async function projectTeam(projectId: string) {
  const p = await db.project.findUnique({ where: { id: projectId }, select: { managerId: true, tasks: { select: { assigneeId: true } } } });
  return [p?.managerId, ...(p?.tasks.map((t) => t.assigneeId) ?? [])];
}
