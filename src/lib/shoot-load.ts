import "server-only";
import { db } from "./db";
import { dayKey } from "./shoots";

/** Shoots per day between two dates (team shoots plus client requests still waiting), and how many videographers there are. */
export async function shootLoad(from: Date, to: Date) {
  const [tasks, requests, capacity] = await Promise.all([
    db.task.findMany({ where: { dueAt: { gte: from, lt: to }, OR: [{ role: "VIDEOGRAPHER" }, { location: { not: null } }] }, select: { dueAt: true } }),
    db.shootRequest.findMany({ where: { status: "REQUESTED", start: { gte: from, lt: to } }, select: { start: true } }),
    db.user.count({ where: { role: "VIDEOGRAPHER", active: true } }),
  ]);
  const load = new Map<string, number>();
  for (const d of [...tasks.map((t) => t.dueAt!), ...requests.map((r) => r.start)]) load.set(dayKey(d), (load.get(dayKey(d)) ?? 0) + 1);
  return { load, capacity };
}
