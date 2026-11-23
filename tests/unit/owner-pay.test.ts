import { test } from "node:test";
import assert from "node:assert/strict";
import { ownerPay } from "../../src/lib/owner-pay";

test("safe to take keeps one month of costs in the bank", () => {
  const r = ownerPay({ incomeYear: 60000, costYear: 40000, drawsYear: 8000, pastMonthCosts: [4000, 5000, 6000] });
  assert.deepEqual(r, { profit: 20000, drawn: 8000, kept: 12000, cushion: 5000, safe: 7000, level: "ok" });
});

test("tight and over", () => {
  assert.equal(ownerPay({ incomeYear: 10000, costYear: 8000, drawsYear: 1000, pastMonthCosts: [3000] }).level, "tight");
  const over = ownerPay({ incomeYear: 10000, costYear: 8000, drawsYear: 3000, pastMonthCosts: [] });
  assert.equal(over.level, "over"); assert.equal(over.safe, 0); assert.equal(over.kept, -1000);
});
