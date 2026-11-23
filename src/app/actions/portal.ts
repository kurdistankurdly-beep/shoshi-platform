"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireClient, currentUser } from "@/lib/auth";
import { makeBrief } from "@/lib/brief";
import { msg, notify, notifyRoles, projectTeam } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { saveUpload } from "@/lib/storage";
import type { FormState } from "./auth";
import { getPortalDict } from "@/lib/portal-i18n";
import { dayKey, dayStatus, parseShootStart } from "@/lib/shoots";
import { shootLoad } from "@/lib/shoot-load";

async function ownProject(projectId: string) {
  const user = await requireClient();
  const project = await db.project.findFirst({ where: { id: projectId, clientId: user.client.id } });
  if (!project) throw new Error("Project not found");
  return { user, project };
}

const IdeaSchema = z.object({
  title: z.string().trim().min(2, "errTitle"),
  body: z.string().trim().min(5, "errBody"),
  side: z.enum(["PRODUCTION", "DEV"]),
  links: z.string().optional(),
  budgetUsd: z.coerce.number().int().min(0).optional(),
});

export async function submitIdea(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireClient();
  const p = IdeaSchema.safeParse({ ...Object.fromEntries(form), budgetUsd: form.get("budgetUsd") || undefined });
  const f = (await getPortalDict()).p.ideas.form;
  if (!p.success) return { error: f[p.error.issues[0].message as "errTitle" | "errBody"] ?? f.errBody };
  const brief = makeBrief(`${p.data.title} ${p.data.body}`, p.data.side);
  const idea = await db.idea.create({
    data: {
      ...p.data, clientId: user.client.id, authorId: user.id, service: brief.service, aiBrief: brief.text, quoteLowUsd: brief.low, quoteHighUsd: brief.high,
    },
  });
  // Reference files attached to the idea.
  for (const f of form.getAll("files")) {
    if (f instanceof File && f.size > 0) {
      const path = await saveUpload(f);
      await db.fileAsset.create({ data: { name: f.name, mime: f.type || "application/octet-stream", size: f.size, path, kind: "reference", clientId: user.client.id, uploaderId: user.id } });
    }
  }
  await notifyRoles(["OWNER", "MANAGER"], msg(k("New idea from {company}: {title}"), { company: user.client.company, title: idea.title }), "/admin/ideas");
  revalidatePath("/portal/ideas");
  return { ok: f.sent };
}

export async function addComment(form: FormData) {
  const projectId = String(form.get("projectId"));
  const { user, project } = await ownProject(projectId);
  const body = String(form.get("body") ?? "").trim();
  if (!body) return;
  const at = form.get("atSecond");
  const x = form.get("x"), y = form.get("y");
  await db.comment.create({
    data: {
      projectId, authorId: user.id, body, fileId: (form.get("fileId") as string) || null,
      atSecond: at !== null && at !== "" ? Number(at) : null, x: x ? Number(x) : null, y: y ? Number(y) : null,
    },
  });
  await notify(await projectTeam(projectId), msg(k("{company} commented on {title}"), { company: user.client.company, title: project.title }), `/admin/projects/${projectId}`, body);
  revalidatePath(`/portal/projects/${projectId}`);
}

export async function approveProject(form: FormData) {
  const { user, project } = await ownProject(String(form.get("projectId")));
  await db.project.update({ where: { id: project.id }, data: { status: "DELIVERED", stage: 4 } });
  await db.fileAsset.updateMany({ where: { projectId: project.id, kind: "deliverable" }, data: { approved: true } });
  await db.client.update({ where: { id: user.client.id }, data: { points: { increment: Math.round(project.priceUsd / 10) } } });
  await notify(await projectTeam(project.id), msg(k("{company} approved {title}"), { company: user.client.company, title: project.title }), `/admin/projects/${project.id}`);
  revalidatePath(`/portal/projects/${project.id}`);
}

/** The client rates a delivered project. The owner approves it before it shows on the website. */
export async function submitReview(form: FormData) {
  const { user, project } = await ownProject(String(form.get("projectId")));
  if (project.status !== "DELIVERED") return;
  const rating = Math.min(5, Math.max(1, Math.round(Number(form.get("rating")) || 5)));
  const text = String(form.get("text") ?? "").trim().slice(0, 600);
  const name = String(form.get("name") ?? "").trim().slice(0, 80) || `${user.name}, ${user.client.company}`;
  if (text.length < 3) return;
  await db.review.upsert({
    where: { projectId: project.id },
    create: { clientId: user.client.id, projectId: project.id, rating, text, name },
    update: { rating, text, name, approved: false },
  });
  await notifyRoles(["OWNER", "MANAGER"], msg(k("{company} rated {title}: {stars}"), { company: user.client.company, title: project.title, stars: "★".repeat(rating) }), "/admin/catalog#reviews", text);
  revalidatePath(`/portal/projects/${project.id}`);
}

export async function requestChanges(form: FormData) {
  const { user, project } = await ownProject(String(form.get("projectId")));
  const note = String(form.get("note") ?? "").trim();
  const back = Math.max(0, project.stage - 1);
  await db.project.update({ where: { id: project.id }, data: { status: "IN_PROGRESS", stage: back } });
  if (note) await db.comment.create({ data: { projectId: project.id, authorId: user.id, body: `Changes requested: ${note}` } });
  await notify(await projectTeam(project.id), msg(k("{company} asked for changes on {title}"), { company: user.client.company, title: project.title }), `/admin/projects/${project.id}`, note);
  revalidatePath(`/portal/projects/${project.id}`);
}

export async function uploadClientFile(form: FormData) {
  const user = await requireClient();
  const projectId = (form.get("projectId") as string) || null;
  if (projectId) await ownProject(projectId);
  for (const f of form.getAll("files")) {
    if (f instanceof File && f.size > 0) {
      const path = await saveUpload(f);
      await db.fileAsset.create({ data: { name: f.name, mime: f.type || "application/octet-stream", size: f.size, path, kind: "reference", projectId, clientId: user.client.id, uploaderId: user.id } });
    }
  }
  revalidatePath("/portal/files");
  if (projectId) revalidatePath(`/portal/projects/${projectId}`);
}

/** Saves an image or video exported from Shoshi Studio. Returns the new file id. */
export async function saveStudioExport(form: FormData) {
  const user = await currentUser();
  if (!user) throw new Error("Not logged in");
  const f = form.get("file");
  if (!(f instanceof File) || f.size === 0) throw new Error("No file");
  const path = await saveUpload(f);
  const file = await db.fileAsset.create({
    data: { name: f.name, mime: f.type, size: f.size, path, kind: "studio", clientId: user.client?.id ?? null, uploaderId: user.id },
  });
  revalidatePath("/portal/files");
  return file.id;
}

export async function saveBrandKit(form: FormData) {
  const user = await requireClient();
  const colors = String(form.get("colors") ?? "").split(/[\s,]+/).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 8);
  const fonts = String(form.get("fonts") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4);
  await db.client.update({ where: { id: user.client.id }, data: { brandKit: { colors, fonts } } });
  revalidatePath("/portal/brand");
}

/** Client says they paid. Staff confirms in Finance, which records the income. */
export async function claimPayment(form: FormData) {
  const user = await requireClient();
  const id = String(form.get("invoiceId"));
  const method = String(form.get("method") ?? "Cash");
  const inv = await db.invoice.findFirst({ where: { id, clientId: user.client.id } });
  if (!inv || inv.status === "PAID") return;
  await db.invoice.update({ where: { id }, data: { method } });
  await notifyRoles(["OWNER", "MANAGER"], msg(k("{company} paid {no} by {method}. Please confirm."), { company: user.client.company, no: inv.number, method }, ["method"]), "/admin/finance");
  revalidatePath("/portal/invoices");
}

export async function readAllNotifications() {
  const user = await currentUser();
  if (!user) redirect("/login");
  await db.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  revalidatePath("/", "layout");
}

/* ---------------- Content calendar: client approves posts ---------------- */

export async function reviewPost(form: FormData) {
  const me = await requireClient();
  const id = String(form.get("id") ?? "");
  const approve = form.get("decision") === "approve";
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const post = await db.contentPost.findFirst({ where: { id, clientId: me.client.id, status: "CLIENT_REVIEW" } });
  if (!post) return;
  await db.contentPost.update({ where: { id }, data: approve ? { status: "APPROVED", clientNote: note || null } : { status: "IN_DESIGN", clientNote: note || "Please change" } });
  const managers = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] }, active: true }, select: { id: true } });
  await notify(
    [post.assigneeId, ...managers.map((m) => m.id)],
    approve ? msg(k("{company} approved: {title}"), { company: me.client.company, title: post.title }) : msg(k("{company} wants changes: {title}"), { company: me.client.company, title: post.title }),
    `/admin/content?client=${me.client.id}`,
    note || undefined,
  );
  revalidatePath("/portal/content");
}

/** The client approves every post waiting for them in one tap (they already saw them on the page). */
export async function approveAllPosts() {
  const me = await requireClient();
  const posts = await db.contentPost.findMany({ where: { clientId: me.client.id, status: "CLIENT_REVIEW" }, select: { id: true, assigneeId: true } });
  if (!posts.length) return;
  await db.contentPost.updateMany({ where: { id: { in: posts.map((p) => p.id) } }, data: { status: "APPROVED" } });
  const managers = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] }, active: true }, select: { id: true } });
  await notify(
    [...posts.map((p) => p.assigneeId), ...managers.map((m) => m.id)],
    msg(k("{company} approved {n} posts"), { company: me.client.company, n: String(posts.length) }),
    `/admin/content?client=${me.client.id}`,
  );
  revalidatePath("/portal/content");
}

/* ---------------- Shoot booking ---------------- */

export async function requestShoot(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireClient();
  const x = (await getPortalDict()).p.shoot;
  const start = parseShootStart(String(form.get("day") ?? ""), String(form.get("hour") ?? ""), new Date());
  if (!start) return { error: x.pickDay };
  const location = String(form.get("location") ?? "").trim().slice(0, 300);
  if (location.length < 2) return { error: x.badLocation };
  const hours = Math.min(10, Math.max(1, Number(form.get("hours")) || 2));
  const projectId = String(form.get("projectId") ?? "") || null;
  if (projectId && !(await db.project.findFirst({ where: { id: projectId, clientId: user.client.id } }))) return { error: x.pickDay };
  const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const { load, capacity, away } = await shootLoad(dayStart, new Date(dayStart.getTime() + 864e5));
  const st = dayStatus(start, load.get(dayKey(start)) ?? 0, capacity, away.get(dayKey(start)) ?? 0);
  if (st === "full" || st === "closed") return { error: x.badDay };
  const note = String(form.get("note") ?? "").trim().slice(0, 1000) || null;
  await db.shootRequest.create({ data: { clientId: user.client.id, projectId, start, hours, location, note } });
  await notifyRoles(["OWNER", "MANAGER"], msg(k("{company} asked for a shoot on {d}"), { company: user.client.company, d: start }), "/admin/calendar", note ?? undefined);
  revalidatePath("/portal/shoots");
  return { ok: x.sent };
}

export async function cancelShoot(form: FormData) {
  const user = await requireClient();
  await db.shootRequest.deleteMany({ where: { id: String(form.get("id")), clientId: user.client.id, status: "REQUESTED" } });
  revalidatePath("/portal/shoots");
}

/* ---------------- Quote answer ---------------- */

/** The client says yes (or no thanks) to a quote. Yes tells the managers to start the project. */
export async function answerQuote(form: FormData) {
  const user = await requireClient();
  const idea = await db.idea.findFirst({ where: { id: String(form.get("id")), clientId: user.client.id, status: "QUOTED" } });
  if (!idea) return;
  if (form.get("answer") === "yes") {
    await db.idea.update({ where: { id: idea.id }, data: { clientOkAt: new Date() } });
    await notifyRoles(["OWNER", "MANAGER"], msg(k("{company} said yes to the quote for {title}"), { company: user.client.company, title: idea.title }), "/admin/ideas");
  } else {
    await db.idea.update({ where: { id: idea.id }, data: { status: "DECLINED" } });
    await notifyRoles(["OWNER", "MANAGER"], msg(k("{company} said no thanks to the quote for {title}"), { company: user.client.company, title: idea.title }), "/admin/ideas");
  }
  revalidatePath("/portal/ideas");
}
