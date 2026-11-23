import { test } from "node:test";
import assert from "node:assert/strict";
import { forecast } from "../../src/lib/forecast";

const now = new Date(2026, 10, 23); // 23 Nov 2026
const base = {
  now,
  packages: [{ priceUsd: 600, side: "PRODUCTION" as const }, { priceUsd: 400, side: "DEV" as const, endDate: new Date(2026, 11, 31) }],
  invoices: [
    { totalUsd: 900, dueAt: new Date(2026, 9, 1), side: "PRODUCTION" as const }, // already late
    { totalUsd: 500, dueAt: new Date(2026, 11, 20), side: "DEV" as const },
    { totalUsd: 300, dueAt: new Date(2027, 1, 5), side: "BOTH" as const },
  ],
  salaries: [{ amountUsd: 1000, side: "PRODUCTION" as const }, { amountUsd: 1200, side: "DEV" as const }],
  pastOtherCosts: [300, 500, 400],
};

test("forecast: packages, late and due invoices, salaries and usual costs", () => {
  const [dec, jan, feb] = forecast(base);
  assert.equal(dec.key, "2026-12");
  assert.equal(dec.packages, 1000);
  assert.equal(dec.invoices, 1400, "late invoices are expected in the first month");
  assert.equal(dec.cost, 2200 + 400);
  assert.equal(dec.profit, 2400 - 2600);
  assert.equal(jan.packages, 600, "a package that ends in December is not counted after");
  assert.equal(jan.invoices, 0);
  assert.equal(feb.invoices, 300);
});

test("forecast: one side of the business", () => {
  const [dec] = forecast({ ...base, side: "DEV" });
  assert.equal(dec.packages, 400);
  assert.equal(dec.invoices, 500);
  assert.equal(dec.salaries, 1200);
  const [, , feb] = forecast({ ...base, side: "DEV" });
  assert.equal(feb.invoices, 150, "shared invoices are split in half");
});
