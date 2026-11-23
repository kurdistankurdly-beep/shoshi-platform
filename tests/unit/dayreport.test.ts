import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanReport, parseReportDay, suggestDone } from "../../src/lib/dayreport";

test("check-in text is prefilled from finished tasks and hours", () => {
  assert.equal(suggestDone([{ title: "Edit reel" }, { title: "Logo v2" }], 150), "✓ Edit reel\n✓ Logo v2\n⏱ 2.5 h");
  assert.equal(suggestDone([], 0), "");
});

test("an empty check-in is refused and blank fields become null", () => {
  assert.equal(cleanReport({ done: "  " }), null);
  assert.deepEqual(cleanReport({ done: " Shot the reel \r\n", blockers: "  ", tomorrow: "Edit" }), { done: "Shot the reel", blockers: null, tomorrow: "Edit" });
});

test("report day falls back to today for bad or future dates", () => {
  const now = new Date(2026, 10, 23, 15);
  assert.equal(parseReportDay("2026-11-20", now).getDate(), 20);
  assert.equal(parseReportDay("2027-01-01", now).getDate(), 23);
  assert.equal(parseReportDay("junk", now).getHours(), 0);
});
