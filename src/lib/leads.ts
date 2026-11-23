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

/** A project's service from the words on a lead ("Reels package", "Online store"...), or the side's usual one. */
export function guessService(text: string | null | undefined, side: string) {
  const s = (text ?? "").toLowerCase();
  const rules: [RegExp, string][] = [
    [/montage|edit/, "montage"], [/reel|video|film|shoot|drone|event|coverage/, "video"], [/design|brand|logo|identity|menu|post/, "design"],
    [/app\b|mobile/, "app"], [/website|site|web|store|shop/, "web"], [/system|pos|booking|stock/, "system"], [/screen|hardware|iot|device|sensor/, "hardware"],
  ];
  for (const [re, key] of rules) if (re.test(s)) return key;
  return side === "DEV" ? "web" : "video";
}

/** Same phone? The last 9 digits match (0750 123 4567 = +964 750 123 4567). */
export const samePhone = (a?: string | null, b?: string | null) => {
  const d = (x?: string | null) => (x ?? "").replace(/\D/g, "").slice(-9);
  return d(a).length === 9 && d(a) === d(b);
};
