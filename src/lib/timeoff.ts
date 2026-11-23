// Time-off rules. No database here, so it is easy to test.
import { dayKey, isClosed } from "./shoots";
import { k } from "./admin-dict";

export const TIME_OFF_KINDS = ["HOLIDAY", "SICK", "PERSONAL"] as const;
export type TimeOffKind = (typeof TIME_OFF_KINDS)[number];
export const TIME_OFF_LABEL: Record<string, string> = { HOLIDAY: k("Holiday"), SICK: k("Sick"), PERSONAL: k("Personal") };
export const TIME_OFF_STATUS: Record<string, { label: string; pill: string }> = {
  ASKED: { label: k("Waiting for an answer"), pill: "pill-y" },
  OK: { label: k("Approved"), pill: "pill-g" },
  NO: { label: k("Not approved"), pill: "pill-r" },
};

/** "YYYY-MM-DD" to local midnight, or null for an impossible date. */
export function parseDay(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return dayKey(d) === s.trim() ? d : null;
}

/** Every day from start to end, both included. */
export function spanDays(start: Date, end: Date): Date[] {
  const out: Date[] = [];
  for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); d <= end && out.length < 400; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push(d);
  return out;
}

/** Working days in the span: Fridays are already off, so they do not count. */
export const workDays = (start: Date, end: Date) => spanDays(start, end).filter((d) => !isClosed(d)).length;

/** Is someone with these approved spans away on this day? */
export const awayOn = (spans: { start: Date; end: Date }[], day: Date) => {
  const key = dayKey(day);
  return spans.some((x) => dayKey(x.start) <= key && key <= dayKey(x.end));
};

/** Checks a request: dates in order, not in the past, at most 60 days long. Returns an error key or null. */
export function checkSpan(start: Date | null, end: Date | null, today: Date): string | null {
  if (!start || !end) return k("Pick the first and last day.");
  if (end < start) return k("The last day is before the first day.");
  if (dayKey(start) < dayKey(today)) return k("The first day is in the past.");
  if (spanDays(start, end).length > 60) return k("That is more than 60 days. Please talk to the owner.");
  return null;
}
