import { test } from "node:test";
import assert from "node:assert/strict";
import { callDays, callIcs, erbilDay, isClosedDay, slotAt, slotOpen } from "../../src/lib/booking";

test("booking: Erbil day rolls over at 21:00 UTC", () => {
  assert.equal(erbilDay(new Date("2026-12-01T20:59:00Z")), "2026-12-01");
  assert.equal(erbilDay(new Date("2026-12-01T21:00:00Z")), "2026-12-02");
});

test("booking: slot times are Erbil time (UTC+3)", () => {
  assert.equal(slotAt("2026-12-02", "10:00")?.toISOString(), "2026-12-02T07:00:00.000Z");
  assert.equal(slotAt("2026-12-02", "09:00"), null);
  assert.equal(slotAt("2026-02-31", "10:00"), null);
  assert.equal(slotAt("bad", "10:00"), null);
});

test("booking: Friday is closed and the window is 14 days", () => {
  assert.equal(isClosedDay("2026-12-04"), true);
  const now = new Date("2026-12-01T05:00:00Z");
  const days = callDays(now);
  assert.equal(days.length, 14);
  assert.equal(days[0], "2026-12-01");
  assert.equal(slotOpen("2026-12-04", "11:00", now), null);
  assert.equal(slotOpen("2026-12-30", "11:00", now), null);
});

test("booking: a slot needs two hours' notice", () => {
  const now = new Date("2026-12-01T07:30:00Z"); // 10:30 in Erbil
  assert.equal(slotOpen("2026-12-01", "12:00", now), null);
  assert.ok(slotOpen("2026-12-01", "12:30", now));
});

test("booking: calendar file has the right start and escapes text", () => {
  const ics = callIcs(new Date("2026-12-02T07:00:00Z"), "Call, Shoshi", "Line 1\nLine 2");
  assert.match(ics, /DTSTART:20261202T070000Z/);
  assert.match(ics, /DTEND:20261202T072000Z/);
  assert.match(ics, /SUMMARY:Call\\, Shoshi/);
  assert.match(ics, /Line 1\\nLine 2/);
});
