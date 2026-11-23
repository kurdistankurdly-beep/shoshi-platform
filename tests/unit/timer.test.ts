import { test } from "node:test";
import assert from "node:assert/strict";
import { clock, timerMinutes } from "../../src/lib/timer";

test("timer: minutes are rounded, mis-taps count nothing, forgotten timers are capped", () => {
  const s = new Date(2026, 10, 23, 9, 0, 0);
  assert.equal(timerMinutes(s, new Date(2026, 10, 23, 9, 0, 20)), 0);
  assert.equal(timerMinutes(s, new Date(2026, 10, 23, 10, 25, 40)), 86);
  assert.equal(timerMinutes(s, new Date(2026, 10, 24, 9, 0, 0)), 720);
  assert.equal(timerMinutes(s, new Date(2026, 10, 23, 8, 0, 0)), 0, "a clock that went back counts nothing");
  assert.equal(clock(65), "1:05");
  assert.equal(clock(0), "0:00");
});
