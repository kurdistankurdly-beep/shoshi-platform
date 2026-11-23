import "server-only";
import { db } from "./db";
import { dayKey } from "./shoots";
import { spanDays } from "./timeoff";

/**
 * Shoots per day between two dates (team shoots plus client requests still waiting), how many videographers
 * there are, and how many of them are on approved time off each day.
 */
export async function shootLoad(from: Date, to: Date) {
  const [tasks, requests, capacity, off] = await Promise.all([
    db.task.findMany({ where: { dueAt: { gte: from, lt: to }, OR: [{ role: "VIDEOGRAPHER" }, { location: { not: null } }] }, select: { dueAt: true } }),
    db.shootRequest.findMany({ where: { status: "REQUESTED", start: { gte: from, lt: to } }, select: { start: true } }),
    db.user.count({ where: { role: "VIDEOGRAPHER", active: true } }),
    db.timeOff.findMany({ where: { status: "OK", start: { lt: to }, end: { gte: new Date(from.getFullYear(), from.getMonth(), from.getDate()) }, user: { role: "VIDEOGRAPHER", active: true } }, select: { start: true, end: true } }),
  ]);
  const away = new Map<string, number>();
  for (const x of off) for (const d of spanDays(x.start, x.end)) away.set(dayKey(d), (away.get(dayKey(d)) ?? 0) + 1);
  const load = new Map<string, number>();
  for (const d of [...tasks.map((t) => t.dueAt!), ...requests.map((r) => r.start)]) load.set(dayKey(d), (load.get(dayKey(d)) ?? 0) + 1);
  return { load, capacity, away };
}
