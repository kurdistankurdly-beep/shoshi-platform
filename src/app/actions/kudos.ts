"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { k } from "@/lib/admin-dict";
import { msg, notify } from "@/lib/notify";
import { cleanThanks } from "@/lib/kudos";

/** A short thank-you to a teammate. It shows on everyone's home page and the person gets a notification. */
export async function sendThanks(form: FormData) {
  const me = await requireStaff();
  const toId = String(form.get("toId") ?? "");
  const body = cleanThanks(form.get("body"));
  if (!body || toId === me.id) return;
  const to = await db.user.findFirst({ where: { id: toId, active: true, role: { not: "CLIENT" } }, select: { id: true } });
  if (!to) return;
  // At most 10 a day per person, so it stays special.
  const since = new Date(Date.now() - 864e5);
  if ((await db.kudos.count({ where: { fromId: me.id, createdAt: { gte: since } } })) >= 10) return;
  await db.kudos.create({ data: { fromId: me.id, toId, body } });
  await notify([toId], msg(k("{name} says thanks"), { name: me.name }), "/admin#thanks", body);
  revalidatePath("/admin");
}
