// Regular care for gear (sensor clean, drone firmware and props, battery check). No database here, so it is easy to test.

export type ServiceLike = { serviceEveryDays: number | null; lastService: Date | null };
export type ServiceState = { due: Date | null; level: "none" | "ok" | "soon" | "due"; daysLeft: number | null };

/** "soon" is a week before the date. Gear with an interval but never serviced is due now. */
export function serviceState(e: ServiceLike, now: Date): ServiceState {
  if (!e.serviceEveryDays || e.serviceEveryDays < 1) return { due: null, level: "none", daysLeft: null };
  if (!e.lastService) return { due: now, level: "due", daysLeft: 0 };
  const due = new Date(e.lastService.getTime() + e.serviceEveryDays * 864e5);
  const daysLeft = Math.ceil((due.getTime() - now.getTime()) / 864e5);
  return { due, level: daysLeft <= 0 ? "due" : daysLeft <= 7 ? "soon" : "ok", daysLeft };
}

/** The morning run reminds once: on the day the service becomes due. */
export function serviceDueToday(e: ServiceLike, today: Date) {
  const s = serviceState(e, today);
  if (!s.due || !e.lastService) return false;
  const tomorrow = new Date(today.getTime() + 864e5);
  return s.due >= today && s.due < tomorrow;
}

/** Choices for the "check it every" box, in days. */
export const SERVICE_EVERY = [0, 30, 60, 90, 180, 365] as const;
