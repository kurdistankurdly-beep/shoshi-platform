import { test } from "node:test";
import assert from "node:assert/strict";
import { serviceMix } from "../../src/lib/service-mix";

test("services are ranked by profit per hour, with weak margins flagged", () => {
  const mix = serviceMix([
    { service: "video", side: "PRODUCTION", price: 1000, profit: 600, hoursUsed: 20 },
    { service: "video", side: "PRODUCTION", price: 1000, profit: 400, hoursUsed: 20 },
    { service: "web", side: "DEV", price: 3000, profit: 2400, hoursUsed: 40 },
    { service: "design", side: "PRODUCTION", price: 500, profit: 50, hoursUsed: 10 },
    { service: "hardware", side: "DEV", price: 800, profit: 0, hoursUsed: 0 },
  ]);
  assert.deepEqual(mix.map((x) => x.service), ["web", "video", "design", "hardware"]);
  assert.equal(mix[0].perHour, 60);
  assert.equal(mix[0].best, true);
  assert.equal(mix[1].projects, 2);
  assert.equal(mix[1].margin, 50);
  assert.equal(mix[2].weak, true); // 10% margin
  assert.equal(mix[3].perHour, null);
});
