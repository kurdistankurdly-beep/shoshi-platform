// Every back-office text must have a Kurdish and an Arabic version, with the same {placeholders}.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ADMIN_AR, ADMIN_KU, translate } from "../../src/lib/admin-dict";
import { adminKeys } from "./admin-keys";

const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

for (const [name, dict] of [["Kurdish", ADMIN_KU], ["Arabic", ADMIN_AR]] as const) {
  test(`every back-office text has ${name}`, () => {
    const keys = adminKeys();
    assert.ok(keys.length > 300, `found only ${keys.length} texts`);
    const missing = keys.filter((k) => !dict[k]);
    assert.deepEqual(missing, [], `${missing.length} missing`);
    const bad = keys.filter((k) => holes(k) !== holes(dict[k]));
    assert.deepEqual(bad, [], "placeholders differ");
  });
}

test("translate fills placeholders and falls back to English", () => {
  assert.equal(translate(null, "{n} open tasks", { n: 3 }), "3 open tasks");
  assert.equal(translate({ "{n} open tasks": "{n} ئەرکی کراوە" }, "{n} open tasks", { n: 2 }), "2 ئەرکی کراوە");
  assert.equal(translate({}, "Unknown"), "Unknown");
});
