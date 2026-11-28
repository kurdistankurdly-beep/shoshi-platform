// Free call booking from the website (/book). No database here, so it is easy to test.
// Times are Erbil time. Iraq has no summer time, so Erbil is always UTC+3.

const OFFSET_H = 3;
export const CALL_TIMES = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"];
export const CALL_DAYS = 14;
/** A slot must be at least this far ahead, so someone is ready to call. */
export const LEAD_MINUTES = 120;

/** The Erbil calendar day of a moment, as "YYYY-MM-DD". */
export function erbilDay(at: Date) {
  const x = new Date(at.getTime() + OFFSET_H * 3600e3);
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}-${String(x.getUTCDate()).padStart(2, "0")}`;
}

/** Friday is the weekend in Kurdistan. `day` is "YYYY-MM-DD". */
export function isClosedDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 5;
}

/** The days shown on the page: today (Erbil time) and the next CALL_DAYS - 1 days. */
export function callDays(now: Date, count = CALL_DAYS) {
  const [y, m, d] = erbilDay(now).split("-").map(Number);
  return Array.from({ length: count }, (_, i) => erbilDay(new Date(Date.UTC(y, m - 1, d + i, 12 - OFFSET_H))));
}

/** "YYYY-MM-DD" + "HH:MM" in Erbil time, as a real moment. Null when the day or time is not valid. */
export function slotAt(day: string, time: string): Date | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!dm || !CALL_TIMES.includes(time)) return null;
  const [h, mi] = time.split(":").map(Number);
  const at = new Date(Date.UTC(+dm[1], +dm[2] - 1, +dm[3], h - OFFSET_H, mi));
  return erbilDay(at) === day ? at : null;
}

/** Can this slot still be booked right now? (Inside the window, not Friday, far enough ahead.) */
export function slotOpen(day: string, time: string, now: Date) {
  const at = slotAt(day, time);
  if (!at || isClosedDay(day) || !callDays(now).includes(day)) return null;
  return at.getTime() - now.getTime() >= LEAD_MINUTES * 60e3 ? at : null;
}

/** A calendar file, so the visitor can add the call to their phone's calendar. */
export function callIcs(at: Date, title: string, details: string, minutes = 20) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Shoshi//Book a call//EN", "BEGIN:VEVENT", `UID:${at.getTime()}@shoshi`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(at)}`, `DTEND:${f(new Date(at.getTime() + minutes * 60e3))}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(details)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
