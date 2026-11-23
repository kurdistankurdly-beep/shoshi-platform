import { test } from "node:test";
import assert from "node:assert/strict";
import { daysLate, isRunTime, lateReminderDue } from "../../src/lib/daily-rules";

test("morning run: payment reminders on day 1, 7, 14 and 30 only", () => {
  const today = new Date(2026, 10, 23, 8, 10);
  const due = (n: number) => new Date(2026, 10, 23 - n, 17, 0);
  assert.equal(daysLate(due(1), today), 1, "time of day does not matter");
  assert.deepEqual([0, 1, 2, 6, 7, 8, 14, 30, 31].map((n) => lateReminderDue(due(n), today)), [false, true, false, false, true, false, true, true, false]);
});

test("morning run: waits for the hour", () => {
  assert.equal(isRunTime(new Date(2026, 10, 23, 7, 59), 8), false);
  assert.equal(isRunTime(new Date(2026, 10, 23, 8, 0), 8), true);
});
