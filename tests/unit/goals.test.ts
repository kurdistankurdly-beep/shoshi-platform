import { test } from "node:test";
import assert from "node:assert/strict";
import { goalPace, isAuto, quarterOf, quarterRange } from "../../src/lib/goals";

test("goals: quarters", () => {
  const [a, b] = quarterRange("2026-Q4")!;
  assert.equal(a.getMonth(), 9);
  assert.equal(b.getFullYear(), 2027);
  assert.equal(b.getMonth(), 0);
  assert.equal(quarterRange("Q4 2026"), null);
  assert.equal(quarterOf(new Date(2026, 10, 23)), "2026-Q4");
  assert.ok(isAuto("income"));
  assert.ok(!isAuto("followers"));
});

test("goals: pace compares progress with the part of the quarter that has passed", () => {
  const range = quarterRange("2026-Q4")!;
  const mid = new Date(2026, 10, 15); // about halfway
  assert.equal(goalPace(5000, 10000, range, mid), "ON_TRACK");
  assert.equal(goalPace(3500, 10000, range, mid), "AT_RISK");
  assert.equal(goalPace(1000, 10000, range, mid), "BEHIND");
  assert.equal(goalPace(10000, 10000, range, mid), "DONE");
  assert.equal(goalPace(0, 10000, range, new Date(2026, 9, 3)), "ON_TRACK", "too early to judge in the first days");
});
