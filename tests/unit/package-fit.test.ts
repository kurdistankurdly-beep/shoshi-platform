import { test } from "node:test";
import assert from "node:assert/strict";
import { fitPackage, type FitPackage } from "../../src/lib/package-fit";

const P: FitPackage[] = [
  { slug: "starter-social", side: "PRODUCTION", priceUsd: 450, priceUnit: "month" },
  { slug: "brand-boost", side: "PRODUCTION", priceUsd: 1200, priceUnit: "month" },
  { slug: "event-coverage", side: "PRODUCTION", priceUsd: 350, priceUnit: "event" },
  { slug: "launch-site", side: "DEV", priceUsd: 600, priceUnit: "from" },
  { slug: "business-system", side: "DEV", priceUsd: 2500, priceUnit: "from" },
  { slug: "app-hardware", side: "DEV", priceUsd: null, priceUnit: "once" },
  { slug: "full-growth", side: "BOTH", priceUsd: 1800, priceUnit: "month" },
  { slug: "new-business-kit", side: "BOTH", priceUsd: 2200, priceUnit: "once" },
];

test("matches side, monthly or one-time, and budget", () => {
  assert.deepEqual(fitPackage(P, "content", "monthly", "low"), { slug: "starter-social", overBudget: false });
  assert.deepEqual(fitPackage(P, "content", "monthly", "mid"), { slug: "brand-boost", overBudget: false });
  assert.deepEqual(fitPackage(P, "content", "once", "low"), { slug: "event-coverage", overBudget: false });
  assert.deepEqual(fitPackage(P, "tech", "once", "low"), { slug: "launch-site", overBudget: false });
  assert.deepEqual(fitPackage(P, "tech", "once", "high"), { slug: "business-system", overBudget: false });
});

test("when nothing fits the budget it says so, or offers a custom quote", () => {
  assert.deepEqual(fitPackage(P, "both", "monthly", "low"), { slug: "full-growth", overBudget: true });
  assert.deepEqual(fitPackage(P.filter((p) => p.slug !== "business-system" && p.slug !== "launch-site"), "tech", "once", "high"), { slug: "app-hardware", overBudget: false });
  assert.equal(fitPackage([], "tech", "once", "low"), null);
});
