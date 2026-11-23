import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDay, monthlyTotal, periodKey, recurringDue } from "../../src/lib/recurring";

test("a monthly bill is due once, on or after its day", () => {
  const now = new Date(2026, 10, 23);
  assert.equal(periodKey(now), "2026-11");
  assert.equal(recurringDue({ active: true, day: 5, lastPeriod: "2026-10" }, now), true);
  assert.equal(recurringDue({ active: true, day: 5, lastPeriod: "2026-11" }, now), false);
  assert.equal(recurringDue({ active: true, day: 25, lastPeriod: "2026-10" }, now), false);
  assert.equal(recurringDue({ active: false, day: 1, lastPeriod: null }, now), false);
  assert.equal(recurringDue({ active: true, day: 1, lastPeriod: null }, now), true);
});

test("day of the month is kept between 1 and 28", () => {
  assert.equal(cleanDay("31"), 28);
  assert.equal(cleanDay("0"), 1);
  assert.equal(cleanDay("abc"), 1);
  assert.equal(cleanDay("10"), 10);
  assert.equal(monthlyTotal([{ active: true, amountUsd: 750 }, { active: false, amountUsd: 90 }, { active: true, amountUsd: 60 }]), 810);
});
