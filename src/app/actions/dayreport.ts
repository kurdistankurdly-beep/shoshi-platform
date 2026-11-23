"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { msg, notify } from "@/lib/notify";
import { k } from "@/lib/admin-dict";
import { getAdminT } from "@/lib/admin-i18n";
import { cleanReport, startOfDay } from "@/lib/dayreport";
import type { FormState } from "./auth";

/** Save today's check-in. A new or changed blocker tells the owner and managers straight away. */
export async function saveDayReport(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff();
  const { t } = await getAdminT();
  const r = cleanReport({ done: String(form.get("done") ?? ""), blockers: String(form.get("blockers") ?? ""), tomorrow: String(form.get("tomorrow") ?? "") });
  if (!r) return { error: t("Write at least one line about what you did today.") };
  const day = startOfDay();
  const before = await db.dayReport.findUnique({ where: { userId_day: { userId: me.id, day } } });
  await db.dayReport.upsert({ where: { userId_day: { userId: me.id, day } }, create: { userId: me.id, day, ...r }, update: r });
  if (r.blockers && r.blockers !== before?.blockers) {
    const admins = await db.user.findMany({ where: { role: { in: ["OWNER", "MANAGER"] }, active: true, id: { not: me.id } }, select: { id: true } });
    await notify(admins.map((a) => a.id), msg(k("{name} is stuck: {text}"), { name: me.name, text: r.blockers.slice(0, 80) }), "/admin/team/reports");
  }
  revalidatePath("/admin");
  revalidatePath("/admin/team/reports");
  return { ok: before ? t("Updated. Thank you.") : t("Sent. Have a good evening.") };
}
