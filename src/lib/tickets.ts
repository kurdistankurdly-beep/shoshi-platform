// Support tickets for finished websites, apps and systems (Shoshi Dev). Pure rules, shared by pages and tests.

export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "DONE"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

/** Who may work on tickets in the back office. */
export const SUPPORT_ROLES = ["OWNER", "MANAGER", "DEVELOPER"] as const;
export const canSupport = (role: string) => (SUPPORT_ROLES as readonly string[]).includes(role);

/** Next number after the highest existing one: T-1001, T-1002, … */
export function nextTicketNumber(existing: string[]) {
  const max = existing.reduce((m, n) => Math.max(m, Number(/^T-(\d+)$/.exec(n)?.[1] ?? 0)), 1000);
  return `T-${max + 1}`;
}

/** How long the client has waited for a first answer, in hours (null when answered). Urgent ones should be answered within 4 hours. */
export function waitingHours(createdAt: Date, firstStaffReplyAt: Date | null, now = new Date()) {
  if (firstStaffReplyAt) return null;
  return Math.floor((now.getTime() - createdAt.getTime()) / 36e5);
}

export const TARGET_HOURS: Record<string, number> = { URGENT: 4, HIGH: 24, NORMAL: 48, LOW: 96 };

export const TICKET_PILL: Record<string, string> = { OPEN: "pill-y", IN_PROGRESS: "pill-t", WAITING: "pill-o", DONE: "pill-g" };
