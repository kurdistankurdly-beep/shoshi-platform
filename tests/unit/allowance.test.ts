import { test } from "node:test";
import assert from "node:assert/strict";
import { allowance } from "../../src/lib/allowance";

const posts = (reels: number, other: number) => [...Array(reels).fill({ format: "reel" }), ...Array(other).fill({ format: "carousel" })];

test("counts reels and designs against the package", () => {
  assert.deepEqual(allowance([{ reelsPerMonth: 8, designsPerMonth: 12 }], posts(3, 12)), [
    { kind: "reels", used: 3, max: 8, level: "ok" },
    { kind: "designs", used: 12, max: 12, level: "full" },
  ]);
  assert.equal(allowance([{ reelsPerMonth: 8, designsPerMonth: 12 }], posts(9, 0))[0].level, "over");
});

test("two packages add up, and packages without numbers show nothing", () => {
  assert.equal(allowance([{ reelsPerMonth: 8, designsPerMonth: null }, { reelsPerMonth: 2, designsPerMonth: null }], posts(1, 1))[0].max, 10);
  assert.deepEqual(allowance([{ reelsPerMonth: null, designsPerMonth: null }], posts(2, 2)), []);
});
