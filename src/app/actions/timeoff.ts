"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { msg, notify, notifyRoles } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getAdminT } from "@/lib/admin-i18n";
import { logActivity } from "@/lib/activity";
import { checkSpan, parseDay, TIME_OFF_KINDS, workDays } from "@/lib/timeoff";
import type { FormState } from "./auth";

const s = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
const refresh = () => ["/admin/time-off", "/admin/calendar", "/admin", "/portal/shoots"].forEach((p) => revalidatePath(p));

/** A team member asks for days off. The owner's own days are approved straight away. */
export async function askTimeOff(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const { t } = await getAdminT();
  const start = parseDay(s(form, "start")), end = parseDay(s(form, "end") || s(form, "start"));
  const err = checkSpan(start, end, new Date());
  if (err) return { error: t(err) };
  const kind = (TIME_OFF_KINDS as readonly string[]).includes(s(form, "kind")) ? s(form, "kind") : "HOLIDAY";
  const clash = await db.timeOff.findFirst({ where: { userId: me.id, status: { not: "NO" }, start: { lte: end! }, end: { gte: start! } } });
  if (clash) return { error: t("You already asked for some of these days.") };
  const owner = me.role === "OWNER";
  await db.timeOff.create({ data: { userId: me.id, start: start!, end: end!, kind, note: s(form, "note").slice(0, 300) || null, status: owner ? "OK" : "ASKED" } });
  if (!owner) {
    // Managers' own requests go to the owner; everyone else's to the owner and the managers.
    const who = me.role === "MANAGER" ? (["OWNER"] as const) : (["OWNER", "MANAGER"] as const);
    const one = start!.getTime() === end!.getTime();
    await notifyRoles([...who], one ? msg(k("{name} asked for a day off: {from}"), { name: me.name, from: start! }) : msg(k("{name} asked for time off: {from} to {to} ({n} work days)"), { name: me.name, from: start!, to: end!, n: workDays(start!, end!) }), "/admin/time-off");
  }
  refresh();
  return { ok: owner ? t("Saved. Your days off are on the calendar.") : t("Sent. You will get a notification when it is answered.") };
}

/** Owner or manager says yes or no. A manager cannot answer their own request. */
export async function answerTimeOff(form: FormData) {
  const me = await requireAdmin();
  const x = await db.timeOff.findUnique({ where: { id: s(form, "id") }, include: { user: true } });
  if (!x || x.status !== "ASKED" || (x.userId === me.id && me.role !== "OWNER")) return;
  if (x.user.role === "MANAGER" && me.role !== "OWNER") return;
  const ok = s(form, "act") === "ok";
  const answer = s(form, "answer").slice(0, 300) || null;
  await db.timeOff.update({ where: { id: x.id }, data: { status: ok ? "OK" : "NO", answer } });
  const vars = { from: x.start, to: x.end };
  await notify([x.userId], ok ? msg(k("Your time off {from} to {to} is approved"), vars) : msg(k("Your time off {from} to {to} was not approved"), vars), "/admin/time-off", answer ?? undefined);
  await logActivity(me.id, ok ? k("Approved time off for {name}") : k("Said no to time off for {name}"), { name: x.user.name }, "/admin/time-off");
  refresh();
}

/** Take back a request (or cancel approved days that have not started yet). */
export async function cancelTimeOff(form: FormData) {
  const me = await requireStaff();
  const x = await db.timeOff.findUnique({ where: { id: s(form, "id") } });
  if (!x || x.userId !== me.id) return;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (x.status === "NO" || x.start < today) return;
  await db.timeOff.delete({ where: { id: x.id } });
  if (x.status === "OK" && me.role !== "OWNER") {
    await notifyRoles(["OWNER", "MANAGER"], msg(k("{name} cancelled time off: {from} to {to}"), { name: me.name, from: x.start, to: x.end }), "/admin/time-off");
  }
  refresh();
}
