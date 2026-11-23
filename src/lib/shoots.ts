// Shoot booking rules, shared by the client portal and the back office. No database here, so it is easy to test.

export type DayStatus = "free" | "busy" | "full" | "closed";

/** Local calendar day as "YYYY-MM-DD". */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Friday is the weekend in Iraq and Kurdistan. */
export const isClosed = (d: Date) => d.getDay() === 5;

/**
 * How a day looks to a client: `load` shoots already that day, `capacity` videographers on the team,
 * `away` of them on approved time off that day.
 */
export function dayStatus(d: Date, load: number, capacity: number, away = 0): DayStatus {
  if (isClosed(d)) return "closed";
  const free = capacity - away;
  if (capacity > 0 && free <= 0) return "full";
  if (load >= Math.max(1, free)) return "full";
  return load > 0 ? "busy" : "free";
}

/** The days a client can pick: from tomorrow, `count` days ahead. */
export function bookableDays(from: Date, count = 35) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
  return Array.from({ length: count }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export const SHOOT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

/**
 * Reads the form's day ("YYYY-MM-DD") and start ("HH") into a local date.
 * Returns null when the day is outside the bookable window or the hour is not offered.
 */
export function parseShootStart(day: string, hour: string, now: Date, windowDays = 35): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const h = Number(hour);
  if (!m || !SHOOT_HOURS.includes(h)) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), h, 0, 0);
  if (dayKey(d) !== day) return null; // e.g. 2026-02-31
  const days = bookableDays(now, windowDays).map(dayKey);
  return days.includes(day) ? d : null;
}
