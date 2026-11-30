import { test } from "node:test";
import assert from "node:assert/strict";
import { ageing, cashFlow, invoiceBalance, invoiceTotals, lateFee, nextNumber, parseLines, profitAndLoss } from "../../src/lib/invoice-math";

test("invoice totals: discount comes off first, then tax on the rest", () => {
  const lines = [{ text: "Reel", qty: 2, priceUsd: 150 }, { text: "Drone day", qty: 1, priceUsd: 200 }];
  assert.deepEqual(invoiceTotals(lines), { subtotal: 500, discount: 0, taxable: 500, tax: 0, total: 500 });
  assert.deepEqual(invoiceTotals(lines, 50, 10), { subtotal: 500, discount: 50, taxable: 450, tax: 45, total: 495 });
  assert.equal(invoiceTotals(lines, 900).total, 0, "a discount never makes the total negative");
});

test("invoice balance: partial payments, refunds, credit notes and older paid invoices", () => {
  const inv = { totalUsd: 1000, status: "SENT" };
  assert.equal(invoiceBalance(inv, []).state, "unpaid");
  const part = invoiceBalance(inv, [{ kind: "PAYMENT", amountUsd: 400 }]);
  assert.equal(part.state, "partial"); assert.equal(part.due, 600);
  const credited = invoiceBalance(inv, [{ kind: "PAYMENT", amountUsd: 900 }, { kind: "CREDIT", amountUsd: 100 }]);
  assert.equal(credited.due, 0); assert.equal(credited.state, "paid");
  const refunded = invoiceBalance({ totalUsd: 1000, status: "PAID" }, [{ kind: "PAYMENT", amountUsd: 1000 }, { kind: "REFUND", amountUsd: 200 }]);
  assert.equal(refunded.net, 800); assert.equal(refunded.due, 200);
  assert.equal(invoiceBalance({ totalUsd: 700, status: "PAID" }, []).paid, 700);
  assert.equal(invoiceBalance({ totalUsd: 700, status: "CANCELLED" }, []).due, 0);
  assert.equal(invoiceBalance(inv, [{ kind: "PAYMENT", amountUsd: 1100 }]).overpaid, 100);
});

test("late fee: a percent per started month after the due date", () => {
  const due = new Date(2026, 0, 1);
  assert.deepEqual(lateFee(1000, due, new Date(2026, 0, 1), 2), { months: 0, fee: 0 });
  assert.deepEqual(lateFee(1000, due, new Date(2026, 0, 10), 2), { months: 1, fee: 20 });
  assert.deepEqual(lateFee(1000, due, new Date(2026, 2, 5), 2), { months: 3, fee: 60 });
  assert.equal(lateFee(1000, due, new Date(2026, 2, 5), 0).fee, 0);
});

test("ageing puts what is owed in lateness groups", () => {
  const now = new Date(2026, 5, 30);
  const d = (n: number) => new Date(now.getTime() - n * 864e5);
  const a = ageing([{ dueUsd: 100, dueAt: d(-5) }, { dueUsd: 200, dueAt: d(10) }, { dueUsd: 300, dueAt: d(45) }, { dueUsd: 400, dueAt: d(120) }, { dueUsd: 0, dueAt: d(10) }], now);
  assert.deepEqual(a.map((x) => x.amount), [100, 200, 300, 0, 400]);
  assert.equal(a[1].count, 1);
});

test("profit and loss: refunds lower sales, direct costs give gross profit, overheads give net profit", () => {
  const pl = profitAndLoss([
    { type: "INCOME", category: "project", amountUsd: 3000 }, { type: "INCOME", category: "package", amountUsd: 2000 },
    { type: "INCOME", category: "refund", amountUsd: -500 },
    { type: "EXPENSE", category: "salaries", amountUsd: 1500 }, { type: "EXPENSE", category: "rent", amountUsd: 700 }, { type: "EXPENSE", category: "software", amountUsd: 300 },
  ]);
  assert.equal(pl.gross, 5000); assert.equal(pl.refunds, 500); assert.equal(pl.netRevenue, 4500);
  assert.equal(pl.directTotal, 1500); assert.equal(pl.grossProfit, 3000);
  assert.equal(pl.overheadTotal, 1000); assert.equal(pl.netProfit, 2000); assert.equal(pl.netMargin, 44);
});

test("cash flow from the opening balance", () => {
  const c = cashFlow(5000, { inUsd: 2000, outUsd: 1500, drawn: 500 }, { inUsd: 3000, outUsd: 1000, drawn: 0 });
  assert.equal(c.start, 5000); assert.equal(c.end, 7000); assert.equal(c.change, 2000);
});

test("numbers and typed lines", () => {
  assert.equal(nextNumber("RC", []), "RC-1001");
  assert.equal(nextNumber("CN", ["CN-1004", "RC-1200", "CN-x"]), "CN-1005");
  assert.deepEqual(parseLines("Brand Boost, December 1200\n3 x Photo 40\nNote only"), [
    { text: "Brand Boost, December", qty: 1, priceUsd: 1200 }, { text: "Photo", qty: 3, priceUsd: 40 }, { text: "Note only", qty: 1, priceUsd: 0 },
  ]);
});
