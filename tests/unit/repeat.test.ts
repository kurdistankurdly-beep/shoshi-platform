import { test } from "node:test";
import assert from "node:assert/strict";
import { asRepeat, nextDue } from "../../src/lib/repeat";

const now = new Date(2026, 10, 23, 9); // Monday 23 Nov 2026

test("weekly and monthly steps from the old due date", () => {
  assert.equal(nextDue(new Date(2026, 10, 23, 17), "WEEKLY", now).getDate(), 30);
  const m = nextDue(new Date(2026, 10, 30, 17), "MONTHLY", now);
  assert.deepEqual([m.getMonth(), m.getDate()], [11, 30]);
  const feb = nextDue(new Date(2027, 0, 31, 17), "MONTHLY", new Date(2027, 0, 31, 9));
  assert.deepEqual([feb.getMonth(), feb.getDate()], [1, 28]);
});

test("daily skips Friday, and a late task never comes back in the past", () => {
  const thu = new Date(2026, 10, 26, 17);
  assert.equal(nextDue(thu, "DAILY", new Date(2026, 10, 26, 18)).getDay(), 6); // Thursday → Saturday
  const late = nextDue(new Date(2026, 10, 2, 17), "WEEKLY", now);
  assert.ok(late > now);
  assert.equal(late.getDate(), 23); // 2, 9, 16 Nov are past; 23 Nov 17:00 is still ahead
  assert.equal(asRepeat("WEEKLY"), "WEEKLY");
  assert.equal(asRepeat("YEARLY"), null);
});
