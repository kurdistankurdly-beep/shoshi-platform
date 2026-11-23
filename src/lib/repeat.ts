import { k } from "./admin-dict";

export const REPEATS = ["DAILY", "WEEKLY", "MONTHLY"] as const;
export type Repeat = (typeof REPEATS)[number];
export const REPEAT_LABEL: Record<Repeat, string> = { DAILY: k("Every work day"), WEEKLY: k("Every week"), MONTHLY: k("Every month") };

export const asRepeat = (v: unknown): Repeat | null => ((REPEATS as readonly string[]).includes(String(v)) ? (v as Repeat) : null);

function step(d: Date, r: Repeat) {
  const x = new Date(d);
  if (r === "DAILY") {
    x.setDate(x.getDate() + 1);
    if (x.getDay() === 5) x.setDate(x.getDate() + 1); // Friday is the weekend
  } else if (r === "WEEKLY") x.setDate(x.getDate() + 7);
  else {
    const day = x.getDate();
    x.setDate(1);
    x.setMonth(x.getMonth() + 1);
    x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); // 31 Jan → 28/29 Feb
  }
  return x;
}

/**
 * When a repeating task is done, the next copy is due one step after the old due date, and never in
 * the past: a weekly task finished two weeks late comes back next week, not twice.
 */
export function nextDue(due: Date | null, r: Repeat, now = new Date()) {
  let d = step(due ?? now, r);
  for (let i = 0; d <= now && i < 400; i++) d = step(d, r);
  return d;
}
