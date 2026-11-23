import { test } from "node:test";
import assert from "node:assert/strict";
import { awayOn, checkSpan, parseDay, spanDays, workDays } from "../../src/lib/timeoff";
import { dayStatus } from "../../src/lib/shoots";

test("time off: dates are read safely and Fridays do not count", () => {
  assert.equal(parseDay("2026-02-31"), null);
  assert.equal(parseDay("tomorrow"), null);
  const sat = parseDay("2026-11-28")!, fri = parseDay("2026-12-04")!;
  assert.equal(spanDays(sat, fri).length, 7);
  assert.equal(workDays(sat, fri), 6, "a week off is six work days");
  assert.equal(workDays(fri, fri), 0);
});

test("time off: away days include the first and the last day", () => {
  const spans = [{ start: new Date(2026, 10, 28), end: new Date(2026, 10, 30) }];
  assert.ok(awayOn(spans, new Date(2026, 10, 28, 15)));
  assert.ok(awayOn(spans, new Date(2026, 10, 30, 23)));
  assert.ok(!awayOn(spans, new Date(2026, 11, 1, 9)));
});

test("time off: requests in the past, backwards or too long are refused", () => {
  const today = new Date(2026, 10, 23, 12);
  assert.equal(checkSpan(new Date(2026, 10, 24), new Date(2026, 10, 25), today), null);
  assert.equal(checkSpan(new Date(2026, 10, 23), new Date(2026, 10, 23), today), null, "today is fine");
  assert.ok(checkSpan(new Date(2026, 10, 22), new Date(2026, 10, 25), today));
  assert.ok(checkSpan(new Date(2026, 10, 26), new Date(2026, 10, 25), today));
  assert.ok(checkSpan(new Date(2026, 10, 24), new Date(2027, 1, 1), today));
  assert.ok(checkSpan(null, null, today));
});

test("time off: a day is full for clients when every videographer is off", () => {
  const sat = new Date(2026, 10, 28);
  assert.equal(dayStatus(sat, 0, 1, 1), "full", "the only videographer is away");
  assert.equal(dayStatus(sat, 0, 2, 1), "free");
  assert.equal(dayStatus(sat, 1, 2, 1), "full", "one free videographer already has a shoot");
  assert.equal(dayStatus(sat, 0, 0, 0), "free", "no videographers on the team: the owner shoots");
});
