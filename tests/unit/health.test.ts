import { test } from "node:test";
import assert from "node:assert/strict";
import { clientHealth } from "../../src/lib/health";

const base = { daysLate: 0, quietDays: 3, busy: true, waiting: 0, waitingDays: 0, lastStars: 5 };

test("a paying, talking client is healthy", () => {
  const h = clientHealth(base);
  assert.equal(h.score, 100);
  assert.equal(h.level, "good");
  assert.deepEqual(h.reasons, []);
});

test("late money and silence push a client to risk", () => {
  const h = clientHealth({ ...base, daysLate: 35, quietDays: 40 });
  assert.equal(h.score, 35);
  assert.equal(h.level, "risk");
  assert.equal(h.reasons.length, 2);
});

test("silence only matters while there is work going on", () => {
  assert.equal(clientHealth({ ...base, busy: false, quietDays: 90 }).score, 100);
  assert.equal(clientHealth({ ...base, quietDays: null }).reasons[0].key, "Never replied in the portal");
});

test("waiting approvals and a low review mean watch", () => {
  assert.equal(clientHealth({ ...base, waiting: 3, waitingDays: 1 }).level, "good"); // 85
  assert.equal(clientHealth({ ...base, waiting: 1, waitingDays: 8, lastStars: 3 }).level, "watch"); // 65
});
