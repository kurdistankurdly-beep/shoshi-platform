import { test } from "node:test";
import assert from "node:assert/strict";
import { followUpState, nextFollowUp } from "../../src/lib/leads";

test("leads: follow-up is late, today or soon by calendar day", () => {
  const now = new Date(2026, 10, 23, 15);
  assert.equal(followUpState(new Date(2026, 10, 22, 23), now), "late");
  assert.equal(followUpState(new Date(2026, 10, 23, 8), now), "today", "earlier today is still today, not late");
  assert.equal(followUpState(new Date(2026, 10, 24, 9), now), "soon");
  assert.equal(followUpState(null, now), null);
});

test("leads: a sent quote is followed up in 3 days, closed leads never", () => {
  const now = new Date(2026, 10, 23, 15);
  assert.equal(nextFollowUp("QUOTE_SENT", now)?.getDate(), 26);
  assert.equal(nextFollowUp("NEW", now)?.getDate(), 24);
  assert.equal(nextFollowUp("WON", now), null);
  assert.equal(nextFollowUp("LOST", now), null);
});

test("a lead's words pick the project's service", async () => {
  const { guessService, samePhone } = await import("../../src/lib/leads");
  assert.equal(guessService("Reels package", "PRODUCTION"), "video");
  assert.equal(guessService("Brand identity", "PRODUCTION"), "design");
  assert.equal(guessService("Online store", "DEV"), "web");
  assert.equal(guessService("Booking app phase 2", "DEV"), "app");
  assert.equal(guessService(null, "DEV"), "web");
  assert.ok(samePhone("0750 123 4567", "+964 750 123 4567"));
  assert.ok(!samePhone("123", "123"));
});
