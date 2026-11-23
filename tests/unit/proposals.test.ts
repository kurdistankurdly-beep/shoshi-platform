import { test } from "node:test";
import assert from "node:assert/strict";
import { nextOfferNumber, offerState, readOfferLines } from "../../src/lib/proposals";

test("price offer: rows are read, empty ones skipped, totals add up", () => {
  const form: Record<string, string> = { text_0: "Brand video", qty_0: "1", price_0: "900", text_1: "Reels", qty_1: "4", price_1: "120", text_2: "", price_2: "50", text_3: "Free thing", price_3: "0", text_4: "Bad qty", qty_4: "-3", price_4: "10" };
  const r = readOfferLines((k) => form[k] ?? "");
  assert.equal(r.items.length, 3);
  assert.equal(r.items[2].qty, 1, "a bad quantity becomes 1");
  assert.equal(r.totalUsd, 900 + 480 + 10);
});

test("price offer: numbers and states", () => {
  assert.equal(nextOfferNumber([]), "P-1001");
  assert.equal(nextOfferNumber(["P-1001", "P-1007"]), "P-1008");
  const now = new Date(2026, 10, 23, 15);
  assert.equal(offerState({ acceptedAt: null, viewedAt: null, validUntil: new Date(2026, 10, 23) }, now), "sent", "valid through its last day");
  assert.equal(offerState({ acceptedAt: null, viewedAt: now, validUntil: new Date(2026, 10, 30) }, now), "seen");
  assert.equal(offerState({ acceptedAt: null, viewedAt: null, validUntil: new Date(2026, 10, 22) }, now), "expired");
  assert.equal(offerState({ acceptedAt: now, viewedAt: now, validUntil: new Date(2026, 10, 22) }, now), "accepted");
});
