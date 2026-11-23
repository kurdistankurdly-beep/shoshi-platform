"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Priority } from "@prisma/client";
import { db } from "@/lib/db";
import { requireClient, requireStaff } from "@/lib/auth";
import { msg, notify, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getPortalDict } from "@/lib/portal-i18n";
import { canSupport, nextTicketNumber, TICKET_STATUSES, type TicketStatus } from "@/lib/tickets";
import type { FormState } from "./auth";

const s = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
const PRIORITIES: Priority[] = ["LOW", "NORMAL", "HIGH", "URGENT"];

async function staff() {
  const me = await requireStaff();
  if (!canSupport(me.role)) redirect("/admin");
  return me;
}
const devs = async () => (await db.user.findMany({ where: { role: "DEVELOPER", active: true }, select: { id: true } })).map((u) => u.id);

/* ---------- Client side ---------- */

export async function openTicket(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireClient();
  const x = (await getPortalDict()).p.support;
  const title = s(form, "title").slice(0, 140), body = s(form, "body").slice(0, 4000);
  if (title.length < 3 || body.length < 5) return { error: x.errEmpty };
  const priority = PRIORITIES.includes(s(form, "priority") as Priority) ? (s(form, "priority") as Priority) : "NORMAL";
  const projectId = s(form, "projectId") || null;
  if (projectId && !(await db.project.findFirst({ where: { id: projectId, clientId: user.client.id } }))) return { error: x.errEmpty };
  const number = nextTicketNumber((await db.ticket.findMany({ select: { number: true } })).map((t) => t.number));
  const t = await db.ticket.create({ data: { number, clientId: user.client.id, projectId, title, body, priority, authorId: user.id } });
  const title2 = msg(priority === "URGENT" ? k("Urgent ticket {no} from {company}: {title}") : k("New ticket {no} from {company}: {title}"), { no: number, company: user.client.company, title });
  await notifyRoles(["OWNER", "MANAGER"], title2, `/admin/support/${t.id}`, body.slice(0, 160));
  await notify(await devs(), title2, `/admin/support/${t.id}`, body.slice(0, 160));
  redirect(`/portal/support/${t.id}`);
}

export async function clientTicketReply(form: FormData) {
  const user = await requireClient();
  const t = await db.ticket.findFirst({ where: { id: s(form, "id"), clientId: user.client.id } });
  if (!t) return;
  const body = s(form, "body").slice(0, 4000);
  if (body) {
    await db.ticketReply.create({ data: { ticketId: t.id, authorId: user.id, body } });
    // A client answer re-opens a ticket that was waiting for them.
    await db.ticket.update({ where: { id: t.id }, data: { status: t.status === "WAITING" || t.status === "DONE" ? "OPEN" : t.status, closedAt: null } });
    const to = t.assigneeId ? [t.assigneeId] : await devs();
    await notify(to, msg(k("{company} replied on {no}"), { company: user.client.company, no: t.number }), `/admin/support/${t.id}`, body.slice(0, 160));
  }
  revalidatePath(`/portal/support/${t.id}`);
}

export async function clientCloseTicket(form: FormData) {
  const user = await requireClient();
  await db.ticket.updateMany({ where: { id: s(form, "id"), clientId: user.client.id }, data: { status: "DONE", closedAt: new Date() } });
  revalidatePath(`/portal/support/${s(form, "id")}`);
  revalidatePath("/portal/support");
}

/* ---------- Shoshi side ---------- */

export async function staffTicketReply(form: FormData) {
  const me = await staff();
  const t = await db.ticket.findUniqueOrThrow({ where: { id: s(form, "id") }, include: { client: true } });
  const body = s(form, "body").slice(0, 4000);
  const next = TICKET_STATUSES.includes(s(form, "status") as TicketStatus) ? (s(form, "status") as TicketStatus) : t.status;
  if (body) {
    await db.ticketReply.create({ data: { ticketId: t.id, authorId: me.id, body } });
    if (!t.firstReplyAt) await db.ticket.update({ where: { id: t.id }, data: { firstReplyAt: new Date() } });
  }
  if (next !== t.status || (!t.assigneeId && body)) {
    await db.ticket.update({ where: { id: t.id }, data: { status: next, closedAt: next === "DONE" ? new Date() : null, assigneeId: t.assigneeId ?? me.id } });
  }
  if (body || next !== t.status) {
    const title = next === "DONE" && t.status !== "DONE" ? msg(k("Ticket {no} is fixed: {title}"), { no: t.number, title: t.title }) : msg(k("Shoshi replied on ticket {no}"), { no: t.number });
    await notify([t.client.userId], title, `/portal/support/${t.id}`, body ? body.slice(0, 160) : undefined);
  }
  revalidatePath(`/admin/support/${t.id}`);
  revalidatePath("/admin/support");
}

export async function assignTicket(form: FormData) {
  const me = await staff();
  const t = await db.ticket.findUniqueOrThrow({ where: { id: s(form, "id") } });
  const assigneeId = s(form, "assigneeId") || null;
  const priority = PRIORITIES.includes(s(form, "priority") as Priority) ? (s(form, "priority") as Priority) : t.priority;
  await db.ticket.update({ where: { id: t.id }, data: { assigneeId, priority } });
  if (assigneeId && assigneeId !== t.assigneeId && assigneeId !== me.id) await notify([assigneeId], msg(k("Ticket {no} is yours: {title}"), { no: t.number, title: t.title }), `/admin/support/${t.id}`);
  revalidatePath(`/admin/support/${t.id}`);
  revalidatePath("/admin/support");
}
