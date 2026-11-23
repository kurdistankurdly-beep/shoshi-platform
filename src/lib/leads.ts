// Sales follow-up rules. No database here, so it is easy to test.
import { dayKey } from "./shoots";

export type FollowUp = "late" | "today" | "soon" | null;

/** How urgent a lead's follow-up is: past, today, or later. */
export function followUpState(nextAt: Date | null | undefined, now: Date): FollowUp {
  if (!nextAt) return null;
  const a = dayKey(nextAt), b = dayKey(now);
  return a < b ? "late" : a === b ? "today" : "soon";
}

/** After a lead moves, when should someone call again? A quote gets 3 days to land; closed leads need nothing. */
export function nextFollowUp(stage: string, now: Date): Date | null {
  const days: Record<string, number> = { NEW: 1, QUOTE_SENT: 3, NEGOTIATING: 2 };
  if (!(stage in days)) return null;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days[stage], 10);
}
