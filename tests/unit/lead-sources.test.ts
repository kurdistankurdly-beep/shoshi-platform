import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceKey, sourceStats } from "../../src/lib/lead-sources";

test("lead sources are grouped, with win rate from closed deals only", () => {
  assert.equal(sourceKey("Referral · Lana Café"), "Referral");
  assert.equal(sourceKey(null), "Other");
  const s = sourceStats([
    { source: "Referral · Lana Café", stage: "WON", valueUsd: 900 },
    { source: "Referral", stage: "LOST", valueUsd: 500 },
    { source: "Instagram", stage: "NEW", valueUsd: 450 },
    { source: "Instagram", stage: "WON", valueUsd: 300 },
    { source: "Instagram", stage: "WON", valueUsd: 300 },
    { source: "", stage: "NEW", valueUsd: 100 },
  ]);
  assert.deepEqual(s.map((x) => x.source), ["Referral", "Instagram", "Other"]);
  assert.equal(s[0].winRate, 50);
  assert.equal(s[1].winRate, 100);
  assert.equal(s[1].openValue, 450);
  assert.equal(s[2].winRate, null);
});
