import { test } from "node:test";
import assert from "node:assert/strict";
import { budgetState, limitCrossed } from "../../src/lib/budget";

test("budget levels: ok, near (80% or fast pace), over", () => {
  const mid = new Date(2026, 10, 15); // 30-day month
  assert.equal(budgetState(100, null, mid).level, "none");
  assert.equal(budgetState(200, 1000, mid).level, "ok");
  assert.equal(budgetState(820, 1000, mid).level, "near");
  assert.equal(budgetState(600, 1000, mid).level, "near"); // on pace for 1200
  assert.equal(budgetState(1100, 1000, mid).level, "over");
  assert.equal(budgetState(1100, 1000, mid).pct, 110);
  assert.equal(budgetState(400, 1000, new Date(2026, 10, 3)).level, "ok"); // too early to judge the pace
});

test("an expense warns once at 80% and once over the limit", () => {
  assert.equal(limitCrossed(700, 850, 1000), 0.8);
  assert.equal(limitCrossed(850, 900, 1000), null);
  assert.equal(limitCrossed(900, 1001, 1000), 1);
  assert.equal(limitCrossed(1001, 1200, 1000), null);
  assert.equal(limitCrossed(100, 2000, 1000), 1);
  assert.equal(limitCrossed(100, 2000, 0), null);
});
