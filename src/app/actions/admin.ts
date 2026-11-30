"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Role, Side, TaskStatus, LeadStage, Priority, GoalStatus, InvoiceStatus, PostStatus, PaymentKind } from "@prisma/client";
import { invoiceBalance, invoiceTotals, nextNumber, parseLines } from "@/lib/invoice-math";
import { moneySettings, saveMoneySettings } from "@/lib/money-settings";
import { db } from "@/lib/db";
import { requireStaff, requireAdmin, requireUser, hashPassword, ADMIN_ROLES } from "@/lib/auth";
import { msg, notify, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { saveUpload } from "@/lib/storage";
import { EXPENSE_CATEGORIES, INVOICE_STATUS_LABEL, ROLE_LABEL, STAGES } from "@/lib/constants";
import type { FormState } from "./auth";
import { budgetLevelCrossed, nextInvoiceNumber, periodOf, salarySide } from "@/lib/money";
import { limitCrossed } from "@/lib/budget";
import { getAdminT } from "@/lib/admin-i18n";
import { logActivity } from "@/lib/activity";
import { iqdRate } from "@/lib/format";
import { guessService, nextFollowUp, samePhone } from "@/lib/leads";
import { timerMinutes } from "@/lib/timer";
import { AUTO_METRICS, isAuto } from "@/lib/goals";
import { rewardReferral } from "@/lib/referral";
import { planTasks } from "@/lib/templates";
import { billingState } from "@/lib/billing";
import { asRepeat, nextDue } from "@/lib/repeat";
import { cleanDay, periodKey } from "@/lib/recurring";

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
  if (form.get("plan")) await addPlannedTasks(p, me.id);
  await notify([p.client.userId], msg(k("New project started: {title}"), { title: p.title }), `/portal/projects/${p.id}`);
  redirect(`/admin/projects/${p.id}`);
}

/**
 * Adds the usual steps for the project's service as dated tasks. Each step goes to the least busy active
 * person in that role (manager steps to the project manager), and each person gets one notification.
 */
async function addPlannedTasks(p: { id: string; code: string; title: string; side: Side; service: string; startDate: Date; dueDate: Date | null; managerId: string | null }, creatorId: string) {
  const { t } = await getAdminT();
  const plan = planTasks(p.service, p.startDate, p.dueDate);
  const people = await db.user.findMany({
    where: { role: { in: [...new Set(plan.map((x) => x.role))] }, active: true },
    select: { id: true, role: true, _count: { select: { tasks: { where: { status: { not: "DONE" } } } } } },
  });
  const load = new Map(people.map((u) => [u.id, u._count.tasks]));
  const pick = (role: Role) => {
    if (role === "MANAGER" && p.managerId) return p.managerId;
    const options = people.filter((u) => u.role === role).sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0));
    const who = options[0]?.id ?? null;
    if (who) load.set(who, (load.get(who) ?? 0) + 1);
    return who;
  };
  const rows = plan.map((x) => ({
    title: t(x.title), role: x.role, side: p.side, projectId: p.id, creatorId, dueAt: x.dueAt, assigneeId: pick(x.role),
    checklist: x.checklist ? x.checklist.map((c) => ({ text: t(c), done: false })) : undefined,
  }));
  await db.task.createMany({ data: rows });
  const counts = new Map<string, number>();
  for (const r of rows) if (r.assigneeId && r.assigneeId !== creatorId) counts.set(r.assigneeId, (counts.get(r.assigneeId) ?? 0) + 1);
  for (const [uid, n] of counts) await notify([uid], msg(k("{n} new tasks for you on {code}"), { n, code: p.code }), "/admin/tasks", p.title);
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
    await notify([p.client.userId], status === "REVIEW" ? msg(k("{title} is ready for your review"), { title: p.title }) : msg(k("{title}: now at \"{stage}\""), { title: p.title, stage: label }, ["stage"]), `/portal/projects/${id}`);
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
  if (count && kind !== "internal") await notify([p.client.userId], kind === "draft" ? msg(k("New draft uploaded for {title}"), { title: p.title }) : msg(k("New final files uploaded for {title}"), { title: p.title }), `/portal/projects/${projectId}`);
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
  await notify([p.client.userId], msg(k("Shoshi replied on {title}"), { title: p.title }), `/portal/projects/${projectId}`, body);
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
      checklist: checklist.length ? checklist : undefined, repeat: asRepeat(s(form, "repeat")),
    },
  });
  if (assigneeId !== me.id) await notify([assigneeId], msg(k("New task: {title}"), { title: t.title }), "/admin/tasks");
  revalidatePath("/admin/tasks");
  if (t.projectId) revalidatePath(`/admin/projects/${t.projectId}`);
}

export async function moveTask(form: FormData) {
  const me = await requireStaff();
  if (s(form, "status") === "DONE" && me.timerTaskId === s(form, "id")) await stopRunning(me.id);
  const id = s(form, "id");
  const status = s(form, "status") as TaskStatus;
  const t = await db.task.update({ where: { id }, data: { status, completedAt: status === "DONE" ? new Date() : null }, include: { project: true } });
  if (status === "DONE" && t.project?.managerId && t.project.managerId !== me.id) await notify([t.project.managerId], msg(k("{name} finished: {title}"), { name: me.name, title: t.title }), `/admin/projects/${t.projectId}`);
  const rep = asRepeat(t.repeat);
  if (status === "DONE" && rep) {
    // The next copy, unless one is already open (done, undone and done again).
    const dueAt = nextDue(t.dueAt, rep);
    const open = await db.task.findFirst({ where: { title: t.title, assigneeId: t.assigneeId, repeat: rep, status: { not: "DONE" }, id: { not: t.id } } });
    if (!open) {
      const list = ((t.checklist as { text: string; done: boolean }[] | null) ?? []).map((c) => ({ text: c.text, done: false }));
      await db.task.create({
        data: {
          title: t.title, details: t.details, priority: t.priority, role: t.role, side: t.side, assigneeId: t.assigneeId, creatorId: t.creatorId, projectId: t.projectId,
          location: t.location, repeat: rep, dueAt, checklist: list.length ? list : undefined,
        },
      });
    }
  }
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
  const projectId = opt(form, "projectId") ?? task?.projectId ?? null;
  await db.timeLog.create({ data: { userId: me.id, minutes, taskId, projectId, note: opt(form, "note") } });
  if (projectId) await budgetAlert(projectId, minutes);
  revalidatePath("/admin/tasks");
  revalidatePath("/admin");
}

/* ---------- Work timer ---------- */

/** Stops a running timer and logs its time on the task (and its project). Returns the minutes logged. */
async function stopRunning(userId: string) {
  const u = await db.user.findUnique({ where: { id: userId }, select: { timerTaskId: true, timerStart: true } });
  if (!u?.timerStart) return 0;
  await db.user.update({ where: { id: userId }, data: { timerTaskId: null, timerStart: null } });
  const minutes = timerMinutes(u.timerStart, new Date());
  if (!minutes) return 0;
  const task = u.timerTaskId ? await db.task.findUnique({ where: { id: u.timerTaskId } }) : null;
  await db.timeLog.create({ data: { userId, minutes, taskId: task?.id ?? null, projectId: task?.projectId ?? null, note: "Timer", date: u.timerStart } });
  if (task?.projectId) await budgetAlert(task.projectId, minutes);
  return minutes;
}

/** Start timing a task. A timer already running is stopped and logged first. Starting also moves a to-do task to "doing". */
export async function startTimer(form: FormData) {
  const me = await requireStaff();
  const task = await db.task.findUnique({ where: { id: s(form, "taskId") } });
  if (!task || task.status === "DONE") return;
  await stopRunning(me.id);
  await db.user.update({ where: { id: me.id }, data: { timerTaskId: task.id, timerStart: new Date() } });
  if (task.status === "TODO" && task.assigneeId === me.id) await db.task.update({ where: { id: task.id }, data: { status: "IN_PROGRESS" } });
  revalidatePath("/admin", "layout");
}

export async function stopTimer() {
  const me = await requireStaff();
  await stopRunning(me.id);
  revalidatePath("/admin", "layout");
}

/** Warns owner and managers once when a project's logged hours pass 80% and again at 100% of its budget. */
async function budgetAlert(projectId: string, added: number) {
  const p = await db.project.findUnique({ where: { id: projectId }, select: { id: true, code: true, title: true, budgetHours: true } });
  if (!p || p.budgetHours <= 0) return;
  const total = (await db.timeLog.aggregate({ where: { projectId }, _sum: { minutes: true } }))._sum.minutes ?? 0;
  const level = budgetLevelCrossed(total - added, total, p.budgetHours);
  if (!level) return;
  const managers = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] }, active: true }, select: { id: true } });
  await notify(
    managers.map((m) => m.id),
    level === 1 ? msg(k("{code} is over its hour budget"), { code: p.code }) : msg(k("{code} has used 80% of its hours"), { code: p.code }),
    `/admin/projects/${p.id}`,
    msg(k("{title}: {a} of {b} hours used. Check the price or the plan."), { title: p.title, a: (total / 60).toFixed(1), b: p.budgetHours }),
  );
}

/* ---------------- Finance ---------------- */

export async function addTransaction(form: FormData) {
  const me = await requireAdmin();
  // Amounts can be typed in dinars; they are kept in dollars at today's rate, with the dinar amount in the note.
  const inIqd = s(form, "currency") === "IQD";
  const raw = Math.max(0, n(form, "amountUsd"));
  const amountUsd = Math.round(inIqd ? raw / iqdRate() : raw);
  const note = [opt(form, "note"), inIqd ? `${raw.toLocaleString("en-US")} IQD` : null].filter(Boolean).join(" · ") || null;
  let receiptId: string | null = null;
  const file = form.get("receipt");
  if (file instanceof File && file.size > 0) {
    const r = await db.fileAsset.create({ data: { name: file.name, mime: file.type || "application/octet-stream", size: file.size, path: await saveUpload(file), kind: "receipt", uploaderId: me.id } });
    receiptId = r.id;
  }
  const tx = await db.transaction.create({
    data: {
      type: s(form, "type") === "INCOME" ? "INCOME" : "EXPENSE", side: side(form), category: s(form, "category") || "other", amountUsd,
      note, date: date(form, "date") ?? new Date(), projectId: opt(form, "projectId"), receiptId,
    },
  });
  await logActivity(me.id, tx.type === "INCOME" ? k("Added income ${amount}: {category}") : k("Added expense ${amount}: {category}"), { amount: tx.amountUsd, category: tx.category }, "/admin/finance", ["category"]);
  if (tx.type === "EXPENSE") await spendAlert(tx.category, tx.amountUsd, tx.date);
  revalidatePath("/admin/finance");
}

/** Tells the owner once when a type of spending passes 80% of its monthly limit, and again when it goes over. */
async function spendAlert(category: string, added: number, when: Date) {
  const b = await db.budget.findUnique({ where: { category } });
  if (!b) return;
  const from = new Date(when.getFullYear(), when.getMonth(), 1), to = new Date(when.getFullYear(), when.getMonth() + 1, 1);
  const now = new Date();
  if (now < from || now >= to) return; // only this month's spending
  const spent = (await db.transaction.aggregate({ where: { type: "EXPENSE", category, date: { gte: from, lt: to } }, _sum: { amountUsd: true } }))._sum.amountUsd ?? 0;
  const level = limitCrossed(spent - added, spent, b.limitUsd);
  if (!level) return;
  const owners = await db.user.findMany({ where: { role: "OWNER", active: true }, select: { id: true } });
  await notify(
    owners.map((o) => o.id),
    level === 1 ? msg(k("Spending on {category} is over the monthly limit"), { category }, ["category"]) : msg(k("Spending on {category} reached 80% of the monthly limit"), { category }, ["category"]),
    "/admin/finance#budgets",
    msg(k("${spent} of ${limit} this month"), { spent, limit: b.limitUsd }),
  );
}

/** Owner sets the monthly limits. An empty box means no limit for that type. */
export async function saveBudgets(form: FormData) {
  const me = await requireUser(["OWNER"]);
  for (const c of EXPENSE_CATEGORIES) {
    const v = Math.round(Number(s(form, `limit_${c}`)));
    if (v > 0) await db.budget.upsert({ where: { category: c }, create: { category: c, limitUsd: v }, update: { limitUsd: v } });
    else await db.budget.deleteMany({ where: { category: c } });
  }
  await logActivity(me.id, k("Updated monthly spending limits"), {}, "/admin/finance#budgets");
  revalidatePath("/admin/finance");
}

/** Owner adds a bill that comes every month. The morning run records it on its day. */
export async function saveRecurring(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const label = s(form, "label").slice(0, 80);
  const amountUsd = Math.round(Math.max(0, n(form, "amountUsd")));
  const category = (EXPENSE_CATEGORIES as readonly string[]).includes(s(form, "category")) ? s(form, "category") : "other";
  if (label.length < 2 || amountUsd < 1) return;
  const day = cleanDay(s(form, "day"));
  // If its day already passed this month, the first one is next month (add this month's by hand if needed).
  const now = new Date();
  const lastPeriod = now.getDate() > day ? periodKey(now) : null;
  await db.recurringCost.create({ data: { label, category, side: side(form), amountUsd, day, lastPeriod } });
  await logActivity(me.id, k("Added a monthly bill: {label}"), { label }, "/admin/finance#recurring");
  revalidatePath("/admin/finance");
}

export async function toggleRecurring(form: FormData) {
  await requireUser(["OWNER"]);
  const r = await db.recurringCost.findUnique({ where: { id: s(form, "id") } });
  if (!r) return;
  await db.recurringCost.update({ where: { id: r.id }, data: { active: !r.active } });
  revalidatePath("/admin/finance");
}

export async function deleteRecurring(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const r = await db.recurringCost.delete({ where: { id: s(form, "id") } });
  await logActivity(me.id, k("Removed a monthly bill: {label}"), { label: r.label }, "/admin/finance#recurring");
  revalidatePath("/admin/finance");
}

/** Owner records money they took out for themself. */
export async function addOwnerDraw(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const amountUsd = Math.round(Math.max(0, n(form, "amountUsd")));
  if (amountUsd < 1) return;
  await db.ownerDraw.create({ data: { amountUsd, note: opt(form, "note")?.slice(0, 120) ?? null, date: date(form, "date") ?? new Date() } });
  await logActivity(me.id, k("Owner took ${amount} out"), { amount: amountUsd }, "/admin/finance#owner-pay");
  revalidatePath("/admin/finance");
}

export async function deleteOwnerDraw(form: FormData) {
  await requireUser(["OWNER"]);
  await db.ownerDraw.deleteMany({ where: { id: s(form, "id") } });
  revalidatePath("/admin/finance");
}

export async function deleteTransaction(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const tx = await db.transaction.delete({ where: { id: s(form, "id") } });
  await logActivity(me.id, tx.type === "INCOME" ? k("Deleted income ${amount}: {category}") : k("Deleted expense ${amount}: {category}"), { amount: tx.amountUsd, category: tx.category }, "/admin/finance", ["category"]);
  revalidatePath("/admin/finance");
}

export async function createInvoice(form: FormData) {
  const me = await requireAdmin();
  const set = await moneySettings();
  const lines = parseLines(s(form, "items"));
  const discountUsd = Math.max(0, Math.round(Number(s(form, "discountUsd")) || 0));
  const taxPct = s(form, "taxPct") === "" ? set.taxPct : Math.min(100, Math.max(0, Number(s(form, "taxPct")) || 0));
  const termsDays = s(form, "termsDays") === "" ? set.termsDays : Math.max(0, Math.round(Number(s(form, "termsDays")) || 0));
  const total = invoiceTotals(lines, discountUsd, taxPct).total;
  const inv = await db.invoice.create({
    data: {
      number: await newInvoiceNumber(), clientId: s(form, "clientId"), projectId: opt(form, "projectId"), items: lines, totalUsd: total, status: "SENT",
      dueAt: date(form, "dueAt") ?? new Date(Date.now() + termsDays * 864e5), discountUsd, taxPct, termsDays, note: opt(form, "note") ?? (set.bankNote || null), rateIqd: iqdRate(),
    },
    include: { client: true },
  });
  await notify([inv.client.userId], msg(k("New invoice {no}: ${amount}"), { no: inv.number, amount: total }), "/portal/invoices");
  await logActivity(me.id, k("Made invoice {no} for {company}: ${amount}"), { no: inv.number, company: inv.client.company, amount: total }, `/invoice/${inv.id}`);
  revalidatePath("/admin/finance");
}

/**
 * Money on an invoice: a payment (all or part), a refund back to the client, or a credit note that lowers what they owe.
 * Payments and refunds are recorded as income (a refund as negative income); a credit note moves no money.
 */
async function invoiceMoney(me: { id: string }, invoiceId: string, kind: PaymentKind, amountUsd: number, method: string | null, note: string | null, when: Date | null) {
  const inv = await db.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { payments: true, project: true, subscription: { include: { package: true } } } });
  if (inv.status === "CANCELLED" || amountUsd <= 0) return null;
  const before = invoiceBalance(inv, inv.payments);
  // Never take more than is owed, or give back more than was paid.
  const amount = kind === "PAYMENT" ? amountUsd : kind === "REFUND" ? Math.min(amountUsd, before.net) : Math.min(amountUsd, before.due);
  if (amount <= 0) return null;
  const prefix = kind === "PAYMENT" ? "RC" : "CN";
  const number = nextNumber(prefix, (await db.payment.findMany({ where: { number: { startsWith: prefix + "-" } }, select: { number: true } })).map((p) => p.number));
  const at = when ?? new Date();
  // Older invoices marked paid before payments were recorded: write that payment down first, so refunds add up.
  const legacy = inv.status === "PAID" && inv.payments.length === 0;
  const after = invoiceBalance({ ...inv, status: legacy ? "SENT" : inv.status }, [...(legacy ? [{ kind: "PAYMENT" as const, amountUsd: inv.totalUsd }] : []), ...inv.payments, { kind, amountUsd: amount }]);
  const side = inv.project?.side ?? inv.subscription?.package.side ?? "PRODUCTION";
  await db.$transaction(async (tx) => {
    if (legacy) await tx.payment.create({ data: { number: `RC-${inv.number}`, invoiceId, amountUsd: inv.totalUsd, method: inv.method, date: inv.paidAt ?? at } });
    const p = await tx.payment.create({ data: { number, kind, invoiceId, amountUsd: amount, method, note, date: at } });
    if (kind !== "CREDIT") {
      await tx.transaction.create({ data: {
        type: "INCOME", side, category: kind === "REFUND" ? "refund" : inv.projectId ? "project" : "package", amountUsd: kind === "REFUND" ? -amount : amount,
        projectId: inv.projectId, invoiceId, paymentId: p.id, date: at, note: `${number} · ${inv.number}`,
      } });
    }
    const paidNow = after.due === 0;
    await tx.invoice.update({ where: { id: invoiceId }, data: {
      status: paidNow ? "PAID" : inv.dueAt < new Date() ? "OVERDUE" : "SENT",
      paidAt: paidNow ? (inv.paidAt && inv.status === "PAID" ? inv.paidAt : at) : null,
      method: kind === "PAYMENT" ? method ?? inv.method : inv.method,
    } });
  });
  return { inv, number, amount, after };
}

export async function recordPayment(form: FormData) {
  const me = await requireAdmin();
  const raw = Number(s(form, "amount")) || 0;
  const amountUsd = Math.round(s(form, "cur") === "IQD" ? raw / iqdRate() : raw);
  const kind = (["PAYMENT", "REFUND", "CREDIT"].includes(s(form, "kind")) ? s(form, "kind") : "PAYMENT") as PaymentKind;
  if (kind !== "PAYMENT" && me.role !== "OWNER") return;
  const r = await invoiceMoney(me, s(form, "id"), kind, amountUsd, kind === "CREDIT" ? null : opt(form, "method") ?? "Cash", opt(form, "note"), date(form, "date"));
  if (!r) return;
  const what = kind === "PAYMENT" ? k("Recorded payment {no} on {inv}: ${amount}") : kind === "REFUND" ? k("Refunded {no} on {inv}: ${amount}") : k("Credit note {no} on {inv}: ${amount}");
  await logActivity(me.id, what, { no: r.number, inv: r.inv.number, amount: r.amount }, `/invoice/${r.inv.id}`);
  if (kind === "PAYMENT" && r.after.due > 0) {
    const c = await db.client.findUnique({ where: { id: r.inv.clientId } });
    await notify([c?.userId], msg(k("We received ${amount} for {no}. Still to pay: ${due}"), { amount: r.amount, no: r.inv.number, due: r.after.due }), "/portal/invoices");
  }
  revalidatePath("/admin/finance");
  revalidatePath("/portal/invoices");
}

export async function saveMoneySettingsForm(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const n = (key: string, min: number, max: number, def: number) => { const v = Number(s(form, key)); return Number.isFinite(v) && s(form, key) !== "" ? Math.min(max, Math.max(min, v)) : def; };
  const cur = await moneySettings();
  await saveMoneySettings({
    openingCash: Math.round(n("openingCash", -1e9, 1e9, cur.openingCash)),
    openingDate: /^\d{4}-\d{2}-\d{2}$/.test(s(form, "openingDate")) ? s(form, "openingDate") : cur.openingDate,
    taxPct: n("taxPct", 0, 100, cur.taxPct), termsDays: Math.round(n("termsDays", 0, 120, cur.termsDays)), lateFeePct: n("lateFeePct", 0, 20, cur.lateFeePct),
    bankNote: s(form, "bankNote").slice(0, 300),
  });
  await logActivity(me.id, k("Changed money settings"), {}, "/admin/finance/statements");
  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/statements");
}

/** Bills a project from its page: half up front, or whatever is still not billed. */
export async function billProject(form: FormData) {
  const me = await requireAdmin();
  const p = await db.project.findUniqueOrThrow({ where: { id: s(form, "id") }, include: { client: true, invoices: true } });
  const b = billingState(p.priceUsd, p.invoices);
  const deposit = s(form, "kind") === "deposit";
  const amount = deposit ? b.deposit : b.left;
  if (amount <= 0) return;
  const { t } = await getAdminT();
  const text = deposit ? t("{title}, deposit 50%", { title: p.title }) : b.invoiced ? t("{title}, final payment", { title: p.title }) : p.title;
  const inv = await db.invoice.create({
    data: { number: await newInvoiceNumber(), clientId: p.clientId, projectId: p.id, items: [{ text, qty: 1, priceUsd: amount }], totalUsd: amount, status: "SENT", dueAt: new Date(Date.now() + 7 * 864e5), termsDays: 7, rateIqd: iqdRate() },
  });
  await notify([p.client.userId], msg(k("New invoice {no}: ${amount}"), { no: inv.number, amount }), "/portal/invoices");
  await logActivity(me.id, k("Made invoice {no} for {company}: ${amount}"), { no: inv.number, company: p.client.company, amount }, `/invoice/${inv.id}`);
  revalidatePath(`/admin/projects/${p.id}`);
  revalidatePath("/admin/finance");
}

async function newInvoiceNumber() {
  return nextInvoiceNumber((await db.invoice.findMany({ select: { number: true } })).map((i) => i.number));
}

/** Bills every active monthly package once for the chosen month (default: this month). Safe to click twice. */
export async function billPackages(form: FormData) {
  const me = await requireAdmin();
  const period = /^\d{4}-\d{2}$/.test(s(form, "period")) ? s(form, "period") : periodOf(new Date());
  const [y, m] = period.split("-").map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const subs = await db.subscription.findMany({
    where: { active: true, startDate: { lt: new Date(y, m, 1) }, invoices: { none: { period } } },
    include: { package: true, client: true },
  });
  for (const sub of subs) {
    const inv = await db.invoice.create({
      data: {
        number: await newInvoiceNumber(), clientId: sub.clientId, subscriptionId: sub.id, period,
        items: [{ text: `${sub.package.nameEn}, ${label}`, qty: 1, priceUsd: sub.priceUsd }], totalUsd: sub.priceUsd, status: "SENT", rateIqd: iqdRate(),
        dueAt: new Date(Math.max(Date.now(), new Date(y, m - 1, 1).getTime()) + 10 * 864e5),
      },
    });
    await notify([sub.client.userId], msg(k("New invoice {no}: ${amount}"), { no: inv.number, amount: sub.priceUsd }), "/portal/invoices", `${sub.package.nameEn}, ${label}`);
  }
  if (subs.length) await logActivity(me.id, k("Billed {count} packages for {period}: ${amount}"), { count: subs.length, period, amount: subs.reduce((a, x) => a + x.priceUsd, 0) }, "/admin/finance");
  revalidatePath("/admin/finance");
}

/** Books the month's salary for every active team member as an expense, once per person per month. Owner only. */
export async function recordSalaries(form: FormData) {
  const me = await requireAdmin();
  if (me.role !== "OWNER") return;
  const period = /^\d{4}-\d{2}$/.test(s(form, "period")) ? s(form, "period") : periodOf(new Date());
  const staff = await db.user.findMany({ where: { active: true, role: { notIn: ["CLIENT", "OWNER"] }, monthlySalary: { gt: 0 }, salaryPayments: { none: { period } } } });
  if (staff.length) {
    await db.transaction.createMany({
      data: staff.map((u) => ({ type: "EXPENSE" as const, category: "salaries", side: salarySide(u.role), amountUsd: u.monthlySalary, userId: u.id, period, note: `Salary ${period} · ${u.name}` })),
      skipDuplicates: true,
    });
    await logActivity(me.id, k("Recorded {count} salaries for {period}: ${amount}"), { count: staff.length, period, amount: staff.reduce((a, u) => a + u.monthlySalary, 0) }, "/admin/finance");
  }
  revalidatePath("/admin/finance");
  revalidatePath("/admin/team");
}

export async function setReview(form: FormData) {
  await requireAdmin();
  const id = s(form, "id");
  if (s(form, "act") === "delete") await db.review.delete({ where: { id } });
  else await db.review.update({ where: { id }, data: { approved: s(form, "act") === "show" } });
  revalidatePath("/admin/catalog");
  revalidatePath("/");
}

export async function setInvoiceStatus(form: FormData) {
  const me = await requireAdmin();
  const id = s(form, "id");
  const status = s(form, "status") as InvoiceStatus;
  const inv = await db.invoice.findUniqueOrThrow({ where: { id }, include: { payments: true } });
  if (status === "PAID" && inv.status !== "PAID") {
    // "Paid" means the rest of the balance came in: recorded as one payment with a receipt number.
    const due = invoiceBalance(inv, inv.payments).due;
    const method = opt(form, "method") ?? inv.method ?? "Cash";
    const r = await invoiceMoney(me, id, "PAYMENT", due, method, null, null);
    if (r) await logActivity(me.id, k("Marked invoice {no} paid: ${amount} by {method}"), { no: inv.number, amount: r.amount, method }, `/invoice/${id}`, ["method"]);
  } else if (status !== inv.status) {
    // An invoice with money on it is settled with a refund or credit note, not cancelled.
    if (status === "CANCELLED" && invoiceBalance(inv, inv.payments).net > 0) return;
    await db.invoice.update({ where: { id }, data: { status } });
    await logActivity(me.id, k("Changed invoice {no} to \"{status}\""), { no: inv.number, status: INVOICE_STATUS_LABEL[status] }, `/invoice/${id}`, ["status"]);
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
  await notify([idea.client?.userId], msg(k("Your quote for \"{title}\" is ready"), { title: idea.title }), "/portal/ideas");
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
  await addPlannedTasks(p, me.id);
  await db.idea.update({ where: { id: idea.id }, data: { status: "ACCEPTED", projectId: p.id } });
  await notify([idea.client?.userId], msg(k("We started your project: {title}"), { title: p.title }), `/portal/projects/${p.id}`);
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
  const metric = s(form, "metric");
  const auto = isAuto(metric) ? metric : null;
  await db.goal.create({ data: { side: side(form), quarter: s(form, "quarter"), title: s(form, "title"), target: n(form, "target"), current: auto ? 0 : n(form, "current"), unit: auto ? AUTO_METRICS[auto].unit : opt(form, "unit"), metric: auto, ownerId: opt(form, "ownerId") } });
  revalidatePath("/admin/strategy");
}

export async function updateGoal(form: FormData) {
  await requireStaff();
  const g = await db.goal.findUniqueOrThrow({ where: { id: s(form, "id") } });
  if (isAuto(g.metric)) return; // counts itself
  await db.goal.update({ where: { id: g.id }, data: { current: n(form, "current"), status: (s(form, "status") || "ON_TRACK") as GoalStatus } });
  revalidatePath("/admin/strategy");
}

export async function createLead(form: FormData) {
  const me = await requireStaff();
  await db.lead.create({
    data: { name: s(form, "name"), phone: opt(form, "phone"), side: side(form), service: opt(form, "service"), valueUsd: n(form, "valueUsd"), monthly: form.get("monthly") === "on", source: opt(form, "source"), ownerId: me.id, nextAt: date(form, "nextAt") ?? nextFollowUp("NEW", new Date()) },
  });
  revalidatePath("/admin/strategy");
}

export async function moveLead(form: FormData) {
  await requireStaff();
  const stage = s(form, "stage") as LeadStage;
  const lead = await db.lead.findUniqueOrThrow({ where: { id: s(form, "id") } });
  // Moving a lead sets the next follow-up for that stage (a closed lead has none).
  const nextAt = lead.stage === stage ? lead.nextAt : nextFollowUp(stage, new Date());
  await db.lead.update({ where: { id: lead.id }, data: { stage, nextAt } });
  if (stage === "WON") await rewardReferral(lead.id);
  revalidatePath("/admin/strategy");
  revalidatePath("/admin");
}

/**
 * A won deal becomes real work: the client (found by phone or name, or added) and, for a one-off job,
 * a project with the usual tasks. Monthly deals open the client page, where the package is added.
 */
export async function leadToProject(form: FormData) {
  const me = await requireAdmin();
  const lead = await db.lead.findUniqueOrThrow({ where: { id: s(form, "id") } });
  if (lead.projectId) redirect(`/admin/projects/${lead.projectId}`);
  const company = (lead.company ?? lead.name).trim();
  const known = lead.clientId ? await db.client.findUnique({ where: { id: lead.clientId } }) : null;
  const candidates = known ? [] : await db.client.findMany({ where: { OR: [{ company: { equals: company, mode: "insensitive" } }, ...(lead.phone ? [{ phone: { not: null } }] : [])] } });
  const client = known ?? candidates.find((c) => c.company.toLowerCase() === company.toLowerCase() || samePhone(c.phone, lead.phone))
    ?? await db.client.create({ data: { company, contact: lead.name, phone: lead.phone, email: lead.email } });
  if (lead.stage !== "WON") await rewardReferral(lead.id);
  if (lead.monthly) {
    await db.lead.update({ where: { id: lead.id }, data: { stage: "WON", nextAt: null, clientId: client.id } });
    await logActivity(me.id, k("Won {name}: added as a client"), { name: company }, `/admin/clients/${client.id}`);
    redirect(`/admin/clients/${client.id}`);
  }
  const count = await db.project.count();
  const side = lead.side;
  const p = await db.project.create({
    data: {
      code: `${side === "DEV" ? "DV" : "PR"}-${1001 + count}`, title: lead.service || company, side, service: guessService(lead.service, side), clientId: client.id,
      managerId: me.id, priceUsd: lead.valueUsd, dueDate: new Date(Date.now() + 14 * 864e5), brief: lead.note,
    },
  });
  await addPlannedTasks(p, me.id);
  await db.lead.update({ where: { id: lead.id }, data: { stage: "WON", nextAt: null, clientId: client.id, projectId: p.id } });
  await logActivity(me.id, k("Won {name}: started {code}"), { name: company, code: p.code }, `/admin/projects/${p.id}`);
  if (client.userId) await notify([client.userId], msg(k("New project started: {title}"), { title: p.title }), `/portal/projects/${p.id}`);
  redirect(`/admin/projects/${p.id}`);
}

/** Pick the next follow-up day for a lead (empty clears it). */
export async function setLeadFollowUp(form: FormData) {
  await requireStaff();
  const d = s(form, "nextAt");
  await db.lead.update({ where: { id: s(form, "id") }, data: { nextAt: /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T10:00:00`) : null } });
  revalidatePath("/admin/strategy");
  revalidatePath("/admin");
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
  if (act === "in") {
    const before = await db.equipment.findUnique({ where: { id }, select: { status: true } });
    // Back from repair counts as a service.
    await db.equipment.update({ where: { id }, data: { status: "AVAILABLE", holderId: null, returnBy: null, ...(before?.status === "REPAIR" ? { lastService: new Date() } : {}) } });
  }
  if (act === "repair") {
    const e = await db.equipment.update({ where: { id }, data: { status: "REPAIR", holderId: null, returnBy: null, notes: opt(form, "notes") } });
    await notifyRoles(["OWNER", "MANAGER"], msg(k("{name} needs repair (reported by {who})"), { name: e.name, who: me.name }), `/admin/equipment/${id}`, e.notes ?? undefined);
  }
  revalidatePath("/admin/equipment");
  revalidatePath(`/admin/equipment/${id}`);
}

/** Admin sets how often an item gets checked, or marks it as checked today. */
export async function serviceEquipment(form: FormData) {
  const me = await requireAdmin();
  const id = s(form, "id");
  if (s(form, "act") === "done") {
    const e = await db.equipment.update({ where: { id }, data: { lastService: new Date() } });
    await logActivity(me.id, k("Checked and cleaned {name}"), { name: e.name }, `/admin/equipment/${id}`);
  } else {
    const every = Math.round(n(form, "every"));
    await db.equipment.update({ where: { id }, data: { serviceEveryDays: every > 0 ? Math.min(every, 730) : null } });
  }
  revalidatePath("/admin/equipment");
  revalidatePath(`/admin/equipment/${id}`);
}

/* ---------------- Team ---------------- */

export async function createStaff(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const role = s(form, "role") as Role;
  if (role === "CLIENT" || role === "OWNER") return;
  await db.user.create({
    data: { email: s(form, "email").toLowerCase(), name: s(form, "name"), phone: opt(form, "phone"), role, passwordHash: await hashPassword(s(form, "password")), hourlyCost: n(form, "hourlyCost"), monthlySalary: n(form, "monthlySalary") },
  });
  await logActivity(me.id, k("Added {name} to the team as {role}, salary ${amount}"), { name: s(form, "name"), role: ROLE_LABEL[role], amount: n(form, "monthlySalary") }, "/admin/team", ["role"]);
  revalidatePath("/admin/team");
}

export async function updateStaff(form: FormData) {
  const me = await requireUser(["OWNER"]);
  const id = s(form, "id");
  const before = await db.user.findUniqueOrThrow({ where: { id } });
  const after = await db.user.update({ where: { id }, data: { hourlyCost: n(form, "hourlyCost"), monthlySalary: n(form, "monthlySalary"), active: form.get("active") === "on", showOnSite: form.get("showOnSite") === "on" } });
  if (before.monthlySalary !== after.monthlySalary || before.hourlyCost !== after.hourlyCost)
    await logActivity(me.id, k("Changed pay for {name}: salary ${a} to ${b}, hour cost ${c} to ${d}"), { name: after.name, a: before.monthlySalary, b: after.monthlySalary, c: before.hourlyCost, d: after.hourlyCost }, "/admin/team");
  if (before.active !== after.active)
    await logActivity(me.id, after.active ? k("Turned on the login of {name}") : k("Turned off the login of {name}"), { name: after.name }, "/admin/team");
  revalidatePath("/admin/team");
  revalidatePath("/about");
}

/* ---------------- Catalog: packages, offers, portfolio ---------------- */

export async function savePackage(form: FormData) {
  await requireAdmin();
  const id = opt(form, "id");
  const lines = (k: string) => s(form, k).split("\n").map((x) => x.trim()).filter(Boolean);
  const features = { en: lines("features"), ku: lines("featuresKu"), ar: lines("featuresAr") };
  const data = {
    side: side(form), nameEn: s(form, "nameEn"), nameKu: opt(form, "nameKu"), nameAr: opt(form, "nameAr"),
    priceUsd: s(form, "priceUsd") ? n(form, "priceUsd") : null, priceUnit: s(form, "priceUnit") || "month", features, popular: form.get("popular") === "on", active: form.get("active") === "on",
    sortOrder: n(form, "sortOrder"),
    reelsPerMonth: s(form, "reelsPerMonth") ? Math.max(0, Math.round(n(form, "reelsPerMonth"))) : null,
    designsPerMonth: s(form, "designsPerMonth") ? Math.max(0, Math.round(n(form, "designsPerMonth"))) : null,
  };
  if (id) await db.package.update({ where: { id }, data });
  else await db.package.create({ data: { ...data, slug: `${data.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}` } });
  revalidatePath("/admin/catalog");
  revalidatePath("/packages");
}

export async function saveOffer(form: FormData) {
  await requireAdmin();
  const id = opt(form, "id");
  const data = { side: side(form), titleEn: s(form, "titleEn"), titleKu: opt(form, "titleKu"), titleAr: opt(form, "titleAr"), bodyEn: s(form, "bodyEn"), bodyKu: opt(form, "bodyKu"), bodyAr: opt(form, "bodyAr"), badge: opt(form, "badge"), endsAt: date(form, "endsAt"), active: form.get("active") === "on" };
  if (id) await db.offer.update({ where: { id }, data }); else await db.offer.create({ data });
  revalidatePath("/admin/catalog");
}

const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "work";

export async function savePortfolio(form: FormData) {
  await requireAdmin();
  const id = opt(form, "id");
  const title = s(form, "title");
  const data = {
    side: side(form), title, category: s(form, "category") || "reel", client: opt(form, "client"), summary: opt(form, "summary"), color: s(form, "color") || "teal",
    featured: form.get("featured") === "on", challenge: opt(form, "challenge"), solution: opt(form, "solution"), results: opt(form, "results"),
    year: s(form, "year") ? n(form, "year") : null,
  };
  if (id) await db.portfolioItem.update({ where: { id }, data });
  else {
    let slug = slugify(title);
    if (await db.portfolioItem.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.portfolioItem.create({ data: { ...data, slug } });
  }
  revalidatePath("/admin/catalog");
  revalidatePath("/work");
}

export async function deletePortfolio(form: FormData) {
  await requireAdmin();
  await db.portfolioItem.delete({ where: { id: s(form, "id") } });
  revalidatePath("/admin/catalog");
}

/* ---------------- Content calendar (monthly clients) ---------------- */

const POST_STATUSES: PostStatus[] = ["PLANNED", "IN_DESIGN", "CLIENT_REVIEW", "APPROVED", "PUBLISHED"];
async function requireContentStaff() {
  const me = await requireStaff();
  if (!ADMIN_ROLES.includes(me.role) && me.role !== "DESIGNER" && me.role !== "EDITOR") redirect("/admin");
  return me;
}

export async function saveContentPost(form: FormData) {
  const me = await requireContentStaff();
  const id = opt(form, "id");
  const data = {
    date: date(form, "date") ?? new Date(), platform: s(form, "platform") || "instagram", format: s(form, "format") || "post",
    title: s(form, "title"), caption: opt(form, "caption"), assigneeId: opt(form, "assigneeId"),
  };
  if (!data.title) return;
  const f = form.get("file");
  let fileId: string | undefined;
  const clientId = id ? (await db.contentPost.findUniqueOrThrow({ where: { id } })).clientId : s(form, "clientId");
  if (f instanceof File && f.size > 0) {
    const path = await saveUpload(f);
    fileId = (await db.fileAsset.create({ data: { name: f.name, mime: f.type || "application/octet-stream", size: f.size, path, kind: "draft", clientId, uploaderId: me.id } })).id;
  }
  if (id) await db.contentPost.update({ where: { id }, data: { ...data, ...(fileId ? { fileId } : {}) } });
  else await db.contentPost.create({ data: { ...data, clientId, fileId } });
  if (data.assigneeId && data.assigneeId !== me.id && !id) await notify([data.assigneeId], msg(k("New post to make: {title}"), { title: data.title }), `/admin/content?client=${clientId}`);
  revalidatePath("/admin/content");
}

export async function setPostStatus(form: FormData) {
  await requireContentStaff();
  const id = s(form, "id");
  const status = s(form, "status") as PostStatus;
  if (!POST_STATUSES.includes(status)) return;
  const p = await db.contentPost.update({ where: { id }, data: { status }, include: { client: true } });
  if (status === "CLIENT_REVIEW") await notify([p.client.userId], msg(k("Post ready for your OK: {title}"), { title: p.title }), "/portal/content");
  revalidatePath("/admin/content");
  revalidatePath("/portal/content");
}

export async function deleteContentPost(form: FormData) {
  await requireContentStaff();
  await db.contentPost.delete({ where: { id: s(form, "id") } });
  revalidatePath("/admin/content");
}

/** Copies last month's plan (same weekdays) into the next month as PLANNED posts. */
export async function copyContentMonth(form: FormData) {
  await requireContentStaff();
  const clientId = s(form, "clientId");
  const [y, m] = s(form, "month").split("-").map(Number); // target month
  const prevStart = new Date(y, m - 2, 1);
  const prevEnd = new Date(y, m - 1, 0, 23, 59);
  const prev = await db.contentPost.findMany({ where: { clientId, date: { gte: prevStart, lte: prevEnd } } });
  const days = new Date(y, m, 0).getDate();
  await db.contentPost.createMany({
    data: prev.map((p) => {
      const d = new Date(p.date);
      return { clientId, title: p.title, platform: p.platform, format: p.format, assigneeId: p.assigneeId, status: "PLANNED" as PostStatus, date: new Date(y, m - 1, Math.min(d.getDate(), days), d.getHours(), d.getMinutes()) };
    }),
  });
  revalidatePath("/admin/content");
}

/* ---------------- Gear booking ---------------- */


/** Books one or more items for a time slot. Refuses if any item is already booked, out past the start, or in repair. */
export async function bookEquipment(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const ids = form.getAll("equipmentId").map(String).filter(Boolean);
  const start = date(form, "start");
  const end = date(form, "end");
  const { t, dateTime: slot } = await getAdminT();
  if (!ids.length) return { error: t("Pick at least one item.") };
  if (!start || !end || end <= start) return { error: t("Pick a start and an end time (end after start).") };
  const [items, clashes] = await Promise.all([
    db.equipment.findMany({ where: { id: { in: ids } }, include: { holder: true } }),
    db.equipmentBooking.findMany({ where: { equipmentId: { in: ids }, start: { lt: end }, end: { gt: start } }, include: { equipment: true, user: true } }),
  ]);
  const problems = [
    ...clashes.map((c) => t("{item} is booked by {who} ({a} to {b})", { item: c.equipment.name, who: c.user.name, a: slot(c.start), b: slot(c.end) })),
    ...items.filter((e) => e.status === "REPAIR").map((e) => t("{item} is in repair", { item: e.name })),
    ...items.filter((e) => e.status === "CHECKED_OUT" && (!e.returnBy || e.returnBy > start)).map((e) =>
      e.returnBy ? t("{item} is out with {who} until {d}", { item: e.name, who: e.holder?.name ?? "—", d: slot(e.returnBy) }) : t("{item} is out with {who}", { item: e.name, who: e.holder?.name ?? "—" })),
  ];
  if (problems.length) return { error: t("Clash: {list}.", { list: problems.join("; ") }) };
  const userId = opt(form, "userId") ?? me.id;
  await db.equipmentBooking.createMany({ data: ids.map((equipmentId) => ({ equipmentId, userId, start, end, note: opt(form, "note"), taskId: opt(form, "taskId") })) });
  if (userId !== me.id) await notify([userId], msg(k("{name} booked gear for you on {d}"), { name: me.name, d: start }), "/admin/equipment");
  revalidatePath("/admin/equipment");
  revalidatePath("/admin/calendar");
  return { ok: t("Booked: {n}", { n: ids.length }) };
}

export async function cancelBooking(form: FormData) {
  const me = await requireStaff();
  const b = await db.equipmentBooking.findUnique({ where: { id: s(form, "id") } });
  if (!b || (b.userId !== me.id && !ADMIN_ROLES.includes(me.role))) return;
  await db.equipmentBooking.delete({ where: { id: b.id } });
  revalidatePath("/admin/equipment");
  revalidatePath("/admin/calendar");
}

/* ---------------- Client detail ---------------- */

export async function updateClient(form: FormData) {
  await requireAdmin();
  const id = s(form, "id");
  await db.client.update({
    where: { id },
    data: { company: s(form, "company"), contact: s(form, "contact"), phone: opt(form, "phone"), email: opt(form, "email"), city: opt(form, "city"), industry: opt(form, "industry"), notes: opt(form, "notes"), points: Math.max(0, n(form, "points")) },
  });
  revalidatePath(`/admin/clients/${id}`);
  revalidatePath("/admin/clients");
}

/** Readable one-time password, e.g. "sun-4821-tea" (no look-alike letters). */
function tempPassword() {
  const words = ["sun", "tea", "kurd", "snow", "rose", "lake", "star", "moon", "hill", "wind", "city", "blue"];
  const r = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  return `${words[r(words.length)]}-${1000 + r(9000)}-${words[r(words.length)]}`;
}

/** Creates the client's portal login, or resets its password. Returns the new password once, to send by WhatsApp. */
export async function clientLogin(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const c = await db.client.findUniqueOrThrow({ where: { id: s(form, "id") }, include: { user: true } });
  const password = tempPassword();
  const passwordHash = await hashPassword(password);
  if (c.user) {
    await db.user.update({ where: { id: c.user.id }, data: { passwordHash, active: true } });
    await logActivity(me.id, k("Made a new portal password for {company}"), { company: c.company }, `/admin/clients/${c.id}`);
    return { ok: `${c.user.email}|${password}` };
  }
  const email = (s(form, "email") || c.email || "").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: (await getAdminT()).t("Write the client's email first.") };
  if (await db.user.findUnique({ where: { email } })) return { error: (await getAdminT()).t("This email already has an account.") };
  const u = await db.user.create({ data: { email, name: c.contact, role: "CLIENT", phone: c.phone, passwordHash } });
  await db.client.update({ where: { id: c.id }, data: { userId: u.id, email } });
  await logActivity(me.id, k("Made a portal login for {company}"), { company: c.company }, `/admin/clients/${c.id}`);
  revalidatePath(`/admin/clients/${c.id}`);
  return { ok: `${email}|${password}` };
}

export async function addSubscription(form: FormData) {
  const me = await requireAdmin();
  const clientId = s(form, "clientId");
  const pkg = await db.package.findUniqueOrThrow({ where: { id: s(form, "packageId") } });
  const sub = await db.subscription.create({ data: { clientId, packageId: pkg.id, priceUsd: s(form, "priceUsd") ? n(form, "priceUsd") : pkg.priceUsd ?? 0, startDate: date(form, "startDate") ?? new Date() }, include: { client: true } });
  await logActivity(me.id, k("Started {package} for {company}: ${amount} a month"), { package: pkg.nameEn, company: sub.client.company, amount: sub.priceUsd }, `/admin/clients/${clientId}`);
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function stopSubscription(form: FormData) {
  const me = await requireAdmin();
  const sub = await db.subscription.update({ where: { id: s(form, "id") }, data: { active: false, endDate: new Date() }, include: { client: true, package: true } });
  await logActivity(me.id, k("Stopped {package} for {company}"), { package: sub.package.nameEn, company: sub.client.company }, `/admin/clients/${sub.clientId}`);
  revalidatePath(`/admin/clients/${sub.clientId}`);
}

/* ---------------- Shoot requests from clients ---------------- */

export async function answerShoot(form: FormData) {
  const me = await requireAdmin();
  const r = await db.shootRequest.findUniqueOrThrow({ where: { id: s(form, "id") }, include: { client: true, project: true } });
  if (r.status !== "REQUESTED") return;
  if (s(form, "act") === "decline") {
    await db.shootRequest.update({ where: { id: r.id }, data: { status: "DECLINED" } });
    await notify([r.client.userId], msg(k("We can't shoot on {d}. Please pick another day."), { d: r.start }), "/portal/shoots", opt(form, "reason") ?? undefined);
  } else {
    const assigneeId = opt(form, "assigneeId");
    const title = `Shoot · ${r.project?.title ?? r.client.company}`;
    const details = [`${r.hours} h · ${r.client.company}`, r.note].filter(Boolean).join("\n");
    const task = await db.task.create({
      data: { title, details, role: "VIDEOGRAPHER", side: "PRODUCTION", priority: "HIGH", assigneeId, creatorId: me.id, projectId: r.projectId, dueAt: r.start, location: r.location },
    });
    await db.shootRequest.update({ where: { id: r.id }, data: { status: "CONFIRMED", taskId: task.id } });
    await notify([r.client.userId], msg(k("Your shoot on {d} is confirmed"), { d: r.start }), "/portal/shoots");
    await notify([assigneeId], msg(k("New task: {title}"), { title }), "/admin/tasks");
  }
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
}

/** Owner makes a new password for a team member who forgot theirs. Returns it once, to send by WhatsApp. */
export async function staffPassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser(["OWNER"]);
  const u = await db.user.findUniqueOrThrow({ where: { id: s(form, "id") } });
  if (u.role === "CLIENT" || u.role === "OWNER") return { error: (await getAdminT()).t("This email already has an account.") };
  const password = tempPassword();
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(password) } });
  await logActivity(me.id, k("Made a new password for {name}"), { name: u.name }, "/admin/team");
  return { ok: `${u.email}|${password}` };
}

/** Makes (or replaces) the secret link to this person's phone calendar feed. A new link stops the old one. */
export async function newCalendarLink() {
  const me = await requireStaff();
  const { randomBytes } = await import("node:crypto");
  await db.user.update({ where: { id: me.id }, data: { calToken: randomBytes(18).toString("base64url") } });
  revalidatePath("/admin/profile");
}
