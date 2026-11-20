"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Role, Side, TaskStatus, LeadStage, Priority, GoalStatus, InvoiceStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff, requireAdmin, requireUser, hashPassword, ADMIN_ROLES } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { saveUpload } from "@/lib/storage";
import { STAGES } from "@/lib/constants";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => Number(f.get(k) || 0);
const opt = (f: FormData, k: string) => s(f, k) || null;
const date = (f: FormData, k: string) => (s(f, k) ? new Date(s(f, k)) : null);
const SIDES: Side[] = ["PRODUCTION", "DEV", "BOTH"];
const side = (f: FormData, k = "side"): Side => (SIDES.includes(s(f, k) as Side) ? (s(f, k) as Side) : "PRODUCTION");

/* ---------------- Projects ---------------- */

export async function createProject(form: FormData) {
  const me = await requireAdmin();
  const sd = side(form);
  const count = await db.project.count();
  const code = `${sd === "DEV" ? "DV" : "PR"}-${1001 + count}`;
  const p = await db.project.create({
    data: {
      code, title: s(form, "title"), side: sd, service: s(form, "service") || "video", clientId: s(form, "clientId"),
      packageId: opt(form, "packageId"), managerId: opt(form, "managerId") ?? me.id, priceUsd: n(form, "priceUsd"),
      budgetHours: n(form, "budgetHours"), dueDate: date(form, "dueDate"), brief: opt(form, "brief"),
    },
    include: { client: true },
  });
  await notify([p.client.userId], `New project started: ${p.title}`, `/portal/projects/${p.id}`);
  redirect(`/admin/projects/${p.id}`);
}

export async function updateProject(form: FormData) {
  const me = await requireStaff();
  const money = ADMIN_ROLES.includes(me.role);
  const id = s(form, "id");
  const p = await db.project.findUniqueOrThrow({ where: { id }, include: { client: true } });
  const stage = Math.max(0, Math.min(STAGES[p.side].length - 1, n(form, "stage")));
  const reviewStage = STAGES[p.side].length - 2;
  const status = stage === STAGES[p.side].length - 1 ? "DELIVERED" : stage === reviewStage ? "REVIEW" : stage === 0 ? "BRIEF" : "IN_PROGRESS";
  await db.project.update({
    where: { id },
    data: {
      stage, status, priceUsd: money && form.has("priceUsd") ? n(form, "priceUsd") : undefined, budgetHours: money && form.has("budgetHours") ? n(form, "budgetHours") : undefined,
      extraCostUsd: money && form.has("extraCostUsd") ? n(form, "extraCostUsd") : undefined, dueDate: form.has("dueDate") ? date(form, "dueDate") : undefined,
      brief: form.has("brief") ? opt(form, "brief") : undefined,
    },
  });
  if (stage !== p.stage) {
    const label = STAGES[p.side][stage];
    await notify([p.client.userId], status === "REVIEW" ? `${p.title} is ready for your review` : `${p.title}: now at "${label}"`, `/portal/projects/${id}`);
  }
  revalidatePath(`/admin/projects/${id}`);
}

export async function uploadProjectFiles(form: FormData) {
  const me = await requireStaff();
  const projectId = s(form, "projectId");
  const kind = s(form, "kind") || "deliverable";
  const p = await db.project.findUniqueOrThrow({ where: { id: projectId }, include: { client: true } });
  let count = 0;
  for (const f of form.getAll("files")) {
    if (f instanceof File && f.size > 0) {
      const path = await saveUpload(f);
      await db.fileAsset.create({ data: { name: f.name, mime: f.type || "application/octet-stream", size: f.size, path, kind, projectId, clientId: p.clientId, uploaderId: me.id } });
      count++;
    }
  }
  if (count && kind !== "internal") await notify([p.client.userId], `New ${kind} uploaded for ${p.title}`, `/portal/projects/${projectId}`);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function staffComment(form: FormData) {
  const me = await requireStaff();
  const projectId = s(form, "projectId");
  const body = s(form, "body");
  if (!body) return;
  const at = s(form, "atSecond"), x = s(form, "x"), y = s(form, "y");
  await db.comment.create({ data: { projectId, authorId: me.id, body, fileId: opt(form, "fileId"), atSecond: at ? Number(at) : null, x: x ? Number(x) : null, y: y ? Number(y) : null } });
  const p = await db.project.findUniqueOrThrow({ where: { id: projectId }, include: { client: true } });
  await notify([p.client.userId], `Shoshi replied on ${p.title}`, `/portal/projects/${projectId}`, body);
  revalidatePath(`/admin/projects/${projectId}`);
}

/* ---------------- Tasks ---------------- */

export async function createTask(form: FormData) {
  const me = await requireStaff();
  const assigneeId = opt(form, "assigneeId") ?? me.id;
  const assignee = await db.user.findUnique({ where: { id: assigneeId } });
  const checklist = s(form, "checklist").split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ text, done: false }));
  const t = await db.task.create({
    data: {
      title: s(form, "title"), details: opt(form, "details"), assigneeId, creatorId: me.id, role: assignee?.role ?? null, side: side(form),
      projectId: opt(form, "projectId"), dueAt: date(form, "dueAt"), location: opt(form, "location"), priority: (s(form, "priority") || "NORMAL") as Priority,
      checklist: checklist.length ? checklist : undefined,
    },
  });
  if (assigneeId !== me.id) await notify([assigneeId], `New task: ${t.title}`, "/admin/tasks");
  revalidatePath("/admin/tasks");
  if (t.projectId) revalidatePath(`/admin/projects/${t.projectId}`);
}

export async function moveTask(form: FormData) {
  const me = await requireStaff();
  const id = s(form, "id");
  const status = s(form, "status") as TaskStatus;
  const t = await db.task.update({ where: { id }, data: { status, completedAt: status === "DONE" ? new Date() : null }, include: { project: true } });
  if (status === "DONE" && t.project?.managerId && t.project.managerId !== me.id) await notify([t.project.managerId], `${me.name} finished: ${t.title}`, `/admin/projects/${t.projectId}`);
  revalidatePath("/admin/tasks");
  revalidatePath("/admin");
}

export async function toggleCheck(form: FormData) {
  await requireStaff();
  const id = s(form, "id"), i = n(form, "i");
  const t = await db.task.findUniqueOrThrow({ where: { id } });
  const list = ((t.checklist as { text: string; done: boolean }[]) ?? []).map((c, k) => (k === i ? { ...c, done: !c.done } : c));
  await db.task.update({ where: { id }, data: { checklist: list } });
  revalidatePath("/admin/tasks");
}

export async function deleteTask(form: FormData) {
  await requireAdmin();
  await db.task.delete({ where: { id: s(form, "id") } });
  revalidatePath("/admin/tasks");
}

export async function logTime(form: FormData) {
  const me = await requireStaff();
  const minutes = Math.round(n(form, "hours") * 60);
  if (minutes <= 0) return;
  const taskId = opt(form, "taskId");
  const task = taskId ? await db.task.findUnique({ where: { id: taskId } }) : null;
  await db.timeLog.create({ data: { userId: me.id, minutes, taskId, projectId: opt(form, "projectId") ?? task?.projectId ?? null, note: opt(form, "note") } });
  revalidatePath("/admin/tasks");
  revalidatePath("/admin");
}

/* ---------------- Finance ---------------- */

export async function addTransaction(form: FormData) {
  await requireAdmin();
  await db.transaction.create({
    data: {
      type: s(form, "type") === "INCOME" ? "INCOME" : "EXPENSE", side: side(form), category: s(form, "category") || "other", amountUsd: Math.round(n(form, "amountUsd")),
      note: opt(form, "note"), date: date(form, "date") ?? new Date(), projectId: opt(form, "projectId"),
    },
  });
  revalidatePath("/admin/finance");
}

export async function deleteTransaction(form: FormData) {
  await requireUser(["OWNER"]);
  await db.transaction.delete({ where: { id: s(form, "id") } });
  revalidatePath("/admin/finance");
}

export async function createInvoice(form: FormData) {
  await requireAdmin();
  const lines = s(form, "items").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(.*?)[\s,;:]+\$?(\d+)$/);
    return m ? { text: m[1], qty: 1, priceUsd: Number(m[2]) } : { text: l, qty: 1, priceUsd: 0 };
  });
  const total = lines.reduce((a, l) => a + l.priceUsd * l.qty, 0);
  const last = await db.invoice.findFirst({ orderBy: { number: "desc" } });
  const num = last ? Number(last.number.replace(/\D/g, "")) + 1 : 1001;
  const inv = await db.invoice.create({
    data: { number: `INV-${num}`, clientId: s(form, "clientId"), projectId: opt(form, "projectId"), items: lines, totalUsd: total, status: "SENT", dueAt: date(form, "dueAt") ?? new Date(Date.now() + 14 * 864e5) },
    include: { client: true },
  });
  await notify([inv.client.userId], `New invoice ${inv.number}: $${total}`, "/portal/invoices");
  revalidatePath("/admin/finance");
}

export async function setInvoiceStatus(form: FormData) {
  await requireAdmin();
  const id = s(form, "id");
  const status = s(form, "status") as InvoiceStatus;
  const inv = await db.invoice.findUniqueOrThrow({ where: { id }, include: { project: true } });
  if (status === "PAID" && inv.status !== "PAID") {
    await db.$transaction([
      db.invoice.update({ where: { id }, data: { status, paidAt: new Date(), method: opt(form, "method") ?? inv.method ?? "Cash" } }),
      db.transaction.create({ data: { type: "INCOME", side: inv.project?.side ?? "PRODUCTION", category: inv.projectId ? "project" : "package", amountUsd: inv.totalUsd, projectId: inv.projectId, invoiceId: id, note: inv.number } }),
    ]);
  } else {
    await db.invoice.update({ where: { id }, data: { status } });
  }
  revalidatePath("/admin/finance");
}

/* ---------------- Clients and ideas ---------------- */

export async function createClient(form: FormData) {
  await requireAdmin();
  const email = s(form, "email").toLowerCase();
  const password = s(form, "password");
  let userId: string | null = null;
  if (email && password) {
    const u = await db.user.create({ data: { email, name: s(form, "contact"), role: "CLIENT", passwordHash: await hashPassword(password), phone: opt(form, "phone") } });
    userId = u.id;
  }
  await db.client.create({ data: { company: s(form, "company"), contact: s(form, "contact"), phone: opt(form, "phone"), email: email || null, city: opt(form, "city"), industry: opt(form, "industry"), userId } });
  revalidatePath("/admin/clients");
}

export async function replyIdea(form: FormData) {
  await requireAdmin();
  const id = s(form, "id");
  const idea = await db.idea.update({
    where: { id },
    data: { reply: opt(form, "reply"), quoteLowUsd: n(form, "low") || null, quoteHighUsd: n(form, "high") || null, status: "QUOTED" },
    include: { client: true },
  });
  await notify([idea.client?.userId], `Your quote for "${idea.title}" is ready`, "/portal/ideas");
  revalidatePath("/admin/ideas");
}

export async function ideaToProject(form: FormData) {
  const me = await requireAdmin();
  const idea = await db.idea.findUniqueOrThrow({ where: { id: s(form, "id") }, include: { client: true } });
  if (!idea.clientId) return;
  const count = await db.project.count();
  const p = await db.project.create({
    data: {
      code: `${idea.side === "DEV" ? "DV" : "PR"}-${1001 + count}`, title: idea.title, side: idea.side, service: idea.service ?? "video", clientId: idea.clientId, managerId: me.id,
      priceUsd: idea.quoteHighUsd ?? 0, brief: `${idea.body}\n\n${idea.aiBrief ?? ""}`.trim(), dueDate: new Date(Date.now() + 14 * 864e5),
    },
  });
  await db.idea.update({ where: { id: idea.id }, data: { status: "ACCEPTED", projectId: p.id } });
  await notify([idea.client?.userId], `We started your project: ${p.title}`, `/portal/projects/${p.id}`);
  redirect(`/admin/projects/${p.id}`);
}

export async function declineIdea(form: FormData) {
  await requireAdmin();
  await db.idea.update({ where: { id: s(form, "id") }, data: { status: "DECLINED", reply: opt(form, "reply") } });
  revalidatePath("/admin/ideas");
}

/* ---------------- Strategy ---------------- */

export async function createGoal(form: FormData) {
  await requireAdmin();
  await db.goal.create({ data: { side: side(form), quarter: s(form, "quarter"), title: s(form, "title"), target: n(form, "target"), current: n(form, "current"), unit: opt(form, "unit"), ownerId: opt(form, "ownerId") } });
  revalidatePath("/admin/strategy");
}

export async function updateGoal(form: FormData) {
  await requireStaff();
  await db.goal.update({ where: { id: s(form, "id") }, data: { current: n(form, "current"), status: (s(form, "status") || "ON_TRACK") as GoalStatus } });
  revalidatePath("/admin/strategy");
}

export async function createLead(form: FormData) {
  const me = await requireStaff();
  await db.lead.create({
    data: { name: s(form, "name"), phone: opt(form, "phone"), side: side(form), service: opt(form, "service"), valueUsd: n(form, "valueUsd"), monthly: form.get("monthly") === "on", source: opt(form, "source"), ownerId: me.id },
  });
  revalidatePath("/admin/strategy");
}

export async function moveLead(form: FormData) {
  await requireStaff();
  await db.lead.update({ where: { id: s(form, "id") }, data: { stage: s(form, "stage") as LeadStage } });
  revalidatePath("/admin/strategy");
}

export async function createPlanItem(form: FormData) {
  await requireAdmin();
  await db.planItem.create({ data: { side: side(form), kind: s(form, "kind") || "idea", title: s(form, "title"), detail: opt(form, "detail"), date: date(form, "date"), level: opt(form, "level") } });
  revalidatePath("/admin/strategy");
}

export async function togglePlanItem(form: FormData) {
  await requireAdmin();
  const p = await db.planItem.findUniqueOrThrow({ where: { id: s(form, "id") } });
  await db.planItem.update({ where: { id: p.id }, data: { done: !p.done } });
  revalidatePath("/admin/strategy");
}

/* ---------------- Equipment ---------------- */

export async function createEquipment(form: FormData) {
  await requireAdmin();
  await db.equipment.create({ data: { name: s(form, "name"), category: s(form, "category") || "other", serial: opt(form, "serial"), valueUsd: n(form, "valueUsd") } });
  revalidatePath("/admin/equipment");
}

export async function equipmentAction(form: FormData) {
  const me = await requireStaff();
  const id = s(form, "id");
  const act = s(form, "act");
  if (act === "out") await db.equipment.update({ where: { id }, data: { status: "CHECKED_OUT", holderId: opt(form, "holderId") ?? me.id, returnBy: date(form, "returnBy") } });
  if (act === "in") await db.equipment.update({ where: { id }, data: { status: "AVAILABLE", holderId: null, returnBy: null } });
  if (act === "repair") await db.equipment.update({ where: { id }, data: { status: "REPAIR", holderId: null, notes: opt(form, "notes") } });
  revalidatePath("/admin/equipment");
}

/* ---------------- Team ---------------- */

export async function createStaff(form: FormData) {
  await requireUser(["OWNER"]);
  const role = s(form, "role") as Role;
  if (role === "CLIENT" || role === "OWNER") return;
  await db.user.create({
    data: { email: s(form, "email").toLowerCase(), name: s(form, "name"), phone: opt(form, "phone"), role, passwordHash: await hashPassword(s(form, "password")), hourlyCost: n(form, "hourlyCost"), monthlySalary: n(form, "monthlySalary") },
  });
  revalidatePath("/admin/team");
}

export async function updateStaff(form: FormData) {
  await requireUser(["OWNER"]);
  const id = s(form, "id");
  await db.user.update({ where: { id }, data: { hourlyCost: n(form, "hourlyCost"), monthlySalary: n(form, "monthlySalary"), active: form.get("active") === "on" } });
  revalidatePath("/admin/team");
}

/* ---------------- Catalog: packages, offers, portfolio ---------------- */

export async function savePackage(form: FormData) {
  await requireAdmin();
  const id = opt(form, "id");
  const features = { en: s(form, "features").split("\n").map((x) => x.trim()).filter(Boolean) };
  const data = {
    side: side(form), nameEn: s(form, "nameEn"), nameKu: opt(form, "nameKu"), nameAr: opt(form, "nameAr"),
    priceUsd: s(form, "priceUsd") ? n(form, "priceUsd") : null, priceUnit: s(form, "priceUnit") || "month", features, popular: form.get("popular") === "on", active: form.get("active") === "on",
    sortOrder: n(form, "sortOrder"),
  };
  if (id) await db.package.update({ where: { id }, data });
  else await db.package.create({ data: { ...data, slug: `${data.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}` } });
  revalidatePath("/admin/catalog");
  revalidatePath("/packages");
}

export async function saveOffer(form: FormData) {
  await requireAdmin();
  const id = opt(form, "id");
  const data = { side: side(form), titleEn: s(form, "titleEn"), titleKu: opt(form, "titleKu"), titleAr: opt(form, "titleAr"), bodyEn: s(form, "bodyEn"), badge: opt(form, "badge"), endsAt: date(form, "endsAt"), active: form.get("active") === "on" };
  if (id) await db.offer.update({ where: { id }, data }); else await db.offer.create({ data });
  revalidatePath("/admin/catalog");
}

export async function savePortfolio(form: FormData) {
  await requireAdmin();
  await db.portfolioItem.create({ data: { side: side(form), title: s(form, "title"), category: s(form, "category") || "reel", client: opt(form, "client"), summary: opt(form, "summary"), color: s(form, "color") || "teal", featured: form.get("featured") === "on" } });
  revalidatePath("/admin/catalog");
}

export async function deletePortfolio(form: FormData) {
  await requireAdmin();
  await db.portfolioItem.delete({ where: { id: s(form, "id") } });
  revalidatePath("/admin/catalog");
}
