import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanThanks, mostThanked } from "../../src/lib/kudos";

test("thank-you notes are cleaned and kept short", () => {
  assert.equal(cleanThanks("  Great   edit\non the reel! "), "Great edit on the reel!");
  assert.equal(cleanThanks("x"), null);
  assert.equal(cleanThanks(null), null);
  assert.equal(cleanThanks("a".repeat(300))!.length, 200);
});

test("most thanked person", () => {
  assert.equal(mostThanked([]), null);
  assert.deepEqual(mostThanked([{ toId: "a" }, { toId: "b" }, { toId: "b" }, { toId: "a" }, { toId: "b" }]), { id: "b", count: 3 });
});
