// Rules for the morning run, kept free of the database so they are easy to test.

/** Days late at which a client gets a payment reminder: a nudge, then a week, two weeks and a month. */
export const LATE_REMINDER_DAYS = [1, 7, 14, 30];

/** Whole days between the due date and today (both read as calendar days). */
export const daysLate = (dueAt: Date, today: Date) =>
  Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - new Date(dueAt.getFullYear(), dueAt.getMonth(), dueAt.getDate()).getTime()) / 864e5);

export const lateReminderDue = (dueAt: Date, today: Date) => LATE_REMINDER_DAYS.includes(daysLate(dueAt, today));

/** Is it time for today's run? After `hour` o'clock (server time). */
export const isRunTime = (now: Date, hour: number) => now.getHours() >= hour;
