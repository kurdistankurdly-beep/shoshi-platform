import { test } from "node:test";
import assert from "node:assert/strict";
import { fold, icsCalendar } from "../../src/lib/ics";

test("calendar feed has events with escaped text and UTC times", () => {
  const out = icsCalendar("Aram · Shoshi", [
    { uid: "t1", title: "Shoot, Lana Café; terrace", start: new Date(Date.UTC(2026, 10, 25, 11, 0)), end: new Date(Date.UTC(2026, 10, 25, 13, 0)), location: "Erbil" },
    { uid: "off1", title: "Day off", start: new Date(2026, 10, 27), end: new Date(2026, 10, 28), allDay: true },
  ], new Date(Date.UTC(2026, 10, 23)));
  assert.ok(out.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(out.includes("SUMMARY:Shoot\\, Lana Café\\; terrace"));
  assert.ok(out.includes("DTSTART:20261125T110000Z"));
  assert.ok(out.includes("DTSTART;VALUE=DATE:20261127"));
  assert.ok(out.includes("DTEND;VALUE=DATE:20261129"));
  assert.equal(out.match(/BEGIN:VEVENT/g)?.length, 2);
});

test("long lines fold at 75 bytes without breaking Kurdish letters", () => {
  const line = "SUMMARY:" + "وێنەگرتن ".repeat(20);
  const folded = fold(line);
  for (const part of folded.split("\r\n")) assert.ok(Buffer.byteLength(part) <= 75);
  assert.equal(folded.split("\r\n ").join(""), line);
});
