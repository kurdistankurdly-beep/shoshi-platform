import { test } from "node:test";
import assert from "node:assert/strict";
import { canSupport, nextTicketNumber, waitingHours } from "../../src/lib/tickets";

test("tickets: numbers count up from T-1001 and ignore odd ones", () => {
  assert.equal(nextTicketNumber([]), "T-1001");
  assert.equal(nextTicketNumber(["T-1001", "T-1009", "X-5000"]), "T-1010");
});

test("tickets: waiting time stops at the first answer; only dev and managers work on them", () => {
  const now = new Date(2026, 10, 23, 12);
  assert.equal(waitingHours(new Date(2026, 10, 23, 7), null, now), 5);
  assert.equal(waitingHours(new Date(2026, 10, 23, 7), new Date(2026, 10, 23, 8), now), null);
  assert.ok(canSupport("DEVELOPER") && canSupport("OWNER") && !canSupport("EDITOR") && !canSupport("CLIENT"));
});
