import { test } from "node:test";
import assert from "node:assert/strict";
import { billingState } from "../../src/lib/billing";

test("project billing: deposit first, then the rest; cancelled bills do not count", () => {
  assert.deepEqual(billingState(1400, []), { invoiced: 0, paid: 0, left: 1400, deposit: 700 });
  assert.deepEqual(billingState(1400, [{ totalUsd: 700, status: "PAID" }, { totalUsd: 300, status: "CANCELLED" }]), { invoiced: 700, paid: 700, left: 700, deposit: 0 });
  assert.equal(billingState(1000, [{ totalUsd: 1200, status: "SENT" }]).left, 0);
  assert.equal(billingState(0, []).deposit, 0);
});
