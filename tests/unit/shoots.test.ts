import { test } from "node:test";
import assert from "node:assert/strict";
import { bookableDays, dayKey, dayStatus, parseShootStart } from "../../src/lib/shoots";

test("shoots: Friday is closed, a full team is full, one shoot makes a day busy", () => {
  const fri = new Date(2026, 10, 27); // Friday 27 Nov 2026
  const sat = new Date(2026, 10, 28);
  assert.equal(dayStatus(fri, 0, 2), "closed");
  assert.equal(dayStatus(sat, 0, 2), "free");
  assert.equal(dayStatus(sat, 1, 2), "busy");
  assert.equal(dayStatus(sat, 2, 2), "full");
  assert.equal(dayStatus(sat, 1, 0), "full", "with no videographer, one shoot fills the day");
});

test("shoots: clients can pick from tomorrow, only offered hours, no impossible dates", () => {
  const now = new Date(2026, 10, 23, 15, 0);
  const days = bookableDays(now, 35);
  assert.equal(dayKey(days[0]), "2026-11-24");
  assert.equal(days.length, 35);
  assert.equal(parseShootStart("2026-11-23", "10", now), null, "today is too late");
  assert.equal(parseShootStart("2026-11-24", "7", now), null, "7:00 is not offered");
  assert.equal(parseShootStart("2026-02-31", "10", now), null);
  assert.equal(parseShootStart("2027-03-01", "10", now), null, "too far ahead");
  const ok = parseShootStart("2026-11-30", "14", now);
  assert.ok(ok);
  assert.equal(ok!.getHours(), 14);
  assert.equal(dayKey(ok!), "2026-11-30");
});
