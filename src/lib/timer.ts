// Work timer rules. No database here, so it is easy to test.

/** Longest a single timer run can count: a forgotten timer never adds more than 12 hours. */
export const TIMER_MAX_MIN = 12 * 60;

/** Whole minutes between start and stop, capped. Under one minute counts as nothing (a mis-tap). */
export function timerMinutes(start: Date, stop: Date) {
  const m = Math.round((stop.getTime() - start.getTime()) / 60000);
  return m < 1 ? 0 : Math.min(TIMER_MAX_MIN, m);
}

/** "1:05" style clock for elapsed minutes. */
export const clock = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
