/** End-of-day check-ins: what I did, what blocks me, what is next. */

export const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

/** Pre-fills "What I did today" from the tasks finished today, so most people only add a line. */
export function suggestDone(finished: { title: string }[], minutes: number, hoursWord = "h") {
  const lines = finished.map((x) => `✓ ${x.title}`);
  if (minutes > 0) lines.push(`⏱ ${(minutes / 60).toFixed(1)} ${hoursWord}`);
  return lines.join("\n");
}

/** Trim and cap each field; an empty "done" is not a check-in. */
export function cleanReport(f: { done?: string; blockers?: string; tomorrow?: string }) {
  const c = (s?: string, n = 1500) => (s ?? "").replace(/\r\n/g, "\n").trim().slice(0, n);
  const done = c(f.done), blockers = c(f.blockers, 600), tomorrow = c(f.tomorrow, 600);
  return done.length < 3 ? null : { done, blockers: blockers || null, tomorrow: tomorrow || null };
}

/** Day from "YYYY-MM-DD" (the reports page), or today when missing or wrong. */
export function parseReportDay(s: string | undefined, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  if (!m) return startOfDay(now);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) || d > now ? startOfDay(now) : d;
}
