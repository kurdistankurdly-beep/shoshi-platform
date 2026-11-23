import { test } from "node:test";
import assert from "node:assert/strict";
import { serviceDueToday, serviceState } from "../../src/lib/gear-service";

const now = new Date(2026, 10, 23, 9);
const ago = (d: number) => new Date(now.getTime() - d * 864e5);

test("service state: none, ok, soon and due", () => {
  assert.equal(serviceState({ serviceEveryDays: null, lastService: null }, now).level, "none");
  assert.equal(serviceState({ serviceEveryDays: 90, lastService: null }, now).level, "due");
  assert.equal(serviceState({ serviceEveryDays: 90, lastService: ago(10) }, now).level, "ok");
  const soon = serviceState({ serviceEveryDays: 90, lastService: ago(85) }, now);
  assert.equal(soon.level, "soon"); assert.equal(soon.daysLeft, 5);
  assert.equal(serviceState({ serviceEveryDays: 30, lastService: ago(40) }, now).level, "due");
});

test("the reminder goes out only on the day it becomes due", () => {
  const today = new Date(2026, 10, 23);
  assert.equal(serviceDueToday({ serviceEveryDays: 30, lastService: new Date(2026, 9, 24, 15) }, today), true);
  assert.equal(serviceDueToday({ serviceEveryDays: 30, lastService: new Date(2026, 9, 20) }, today), false);
  assert.equal(serviceDueToday({ serviceEveryDays: 30, lastService: new Date(2026, 9, 26) }, today), false);
  assert.equal(serviceDueToday({ serviceEveryDays: 30, lastService: null }, today), false);
});
