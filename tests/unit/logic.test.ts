// Unit tests for the business rules. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteRange, QUOTE_SERVICES } from "../../src/lib/quote";
import { makeBrief } from "../../src/lib/brief";
import { projectMoney, sideShare, budgetLevelCrossed, periodOf, salarySide, nextInvoiceNumber } from "../../src/lib/money";
import { createLimiter } from "../../src/lib/limiter";
import { featuresI18n } from "../../prisma/seed-i18n";

test("quote: range is ordered, rounded to $10 and grows with quantity", () => {
  for (const s of QUOTE_SERVICES) {
    const one = quoteRange(s.key, 1, []);
    const five = quoteRange(s.key, 5, []);
    assert.ok(one.low < one.high, `${s.key} low < high`);
    assert.equal(one.low % 10, 0);
    assert.equal(one.high % 10, 0);
    assert.ok(five.low > one.low, `${s.key} grows with qty`);
  }
});

test("quote: volume discount makes each extra unit cheaper, extras add cost", () => {
  const one = quoteRange("reels", 1, []);
  const ten = quoteRange("reels", 10, []);
  assert.ok(ten.low < one.low * 10);
  assert.ok(quoteRange("reels", 4, ["drone"]).low > quoteRange("reels", 4, []).low);
});

test("brief: understands English, Kurdish and Arabic requests", () => {
  assert.equal(makeBrief("We need 4 reels for instagram").side, "PRODUCTION");
  assert.equal(makeBrief("We want a website for our shop").side, "DEV");
  assert.equal(makeBrief("ماڵپەڕێکمان دەوێت").side, "DEV");
  assert.equal(makeBrief("نريد تطبيق للحجز").side, "DEV");
  assert.equal(makeBrief("ڤیدیۆیەک بۆ ڕێستورانتەکەمان").side, "PRODUCTION");
  const b = makeBrief("wedding film with drone, urgent");
  assert.ok(b.low > 0 && b.high >= b.low);
  assert.match(b.text, /Service:/);
});

test("profit: price minus staff time minus extra costs", () => {
  const m = projectMoney({ priceUsd: 1000, extraCostUsd: 100, budgetHours: 20 }, [
    { minutes: 600, hourlyCost: 10 }, // 10 h × $10
    { minutes: 300, hourlyCost: 8 }, // 5 h × $8
  ]);
  assert.equal(m.cost, 240);
  assert.equal(m.profit, 760);
  assert.equal(m.margin, 76);
  assert.equal(m.hoursUsed, 15);
  assert.equal(m.overBudget, false);
});

test("profit: over budget when hours pass the budget or profit goes negative", () => {
  assert.equal(projectMoney({ priceUsd: 1000, extraCostUsd: 0, budgetHours: 10 }, [{ minutes: 660, hourlyCost: 1 }]).overBudget, true);
  assert.equal(projectMoney({ priceUsd: 100, extraCostUsd: 150, budgetHours: 0 }, []).overBudget, true);
  assert.equal(projectMoney({ priceUsd: 0, extraCostUsd: 0, budgetHours: 0 }, []).margin, null);
});

test("shared money is split 50/50 between Production and Dev", () => {
  assert.equal(sideShare(1000, "BOTH", "ALL"), 1000);
  assert.equal(sideShare(1000, "BOTH", "DEV"), 500);
  assert.equal(sideShare(1000, "DEV", "DEV"), 1000);
  assert.equal(sideShare(1000, "PRODUCTION", "DEV"), 0);
});

test("budget alert fires once at 80% and once at 100%", () => {
  assert.equal(budgetLevelCrossed(0, 7 * 60, 10), null);
  assert.equal(budgetLevelCrossed(7 * 60, 8 * 60, 10), 0.8);
  assert.equal(budgetLevelCrossed(8 * 60, 9 * 60, 10), null);
  assert.equal(budgetLevelCrossed(9 * 60, 11 * 60, 10), 1);
  assert.equal(budgetLevelCrossed(7 * 60, 11 * 60, 10), 1);
  assert.equal(budgetLevelCrossed(0, 999, 0), null);
});

test("monthly bills and salaries: month keys, sides and invoice numbers", () => {
  assert.equal(periodOf(new Date(2026, 0, 31)), "2026-01");
  assert.equal(periodOf(new Date(2026, 10, 1)), "2026-11");
  assert.equal(salarySide("DEVELOPER"), "DEV");
  assert.equal(salarySide("EDITOR"), "PRODUCTION");
  assert.equal(salarySide("MANAGER"), "BOTH");
  assert.equal(nextInvoiceNumber([]), "INV-1001");
  assert.equal(nextInvoiceNumber(["INV-1040", "INV-1046", "INV-1042"]), "INV-1047");
  assert.equal(nextInvoiceNumber(["INV-9999", "INV-10000"]), "INV-10001");
});

test("rate limiter blocks after max tries and frees up after the window", () => {
  let now = 0;
  const l = createLimiter(() => now);
  for (let i = 0; i < 3; i++) assert.equal(l.allow("k", 3, 1000), true);
  assert.equal(l.allow("k", 3, 1000), false);
  assert.equal(l.allow("other", 3, 1000), true);
  now = 1001;
  assert.equal(l.allow("k", 3, 1000), true);
  l.reset("k");
});

test("every demo package feature has Kurdish and Arabic text", () => {
  const f = featuresI18n(["8 short reels", "Website + hosting"]);
  assert.equal(f.en.length, 2);
  assert.notEqual(f.ku[0], f.en[0]);
  assert.notEqual(f.ar[1], f.en[1]);
});
