import { test } from "node:test";
import assert from "node:assert/strict";
import { planTasks, PROJECT_PLANS } from "../../src/lib/templates";
import { SERVICES } from "../../src/lib/constants";

test("every service has a plan, ending on the due date", () => {
  for (const s of SERVICES) assert.ok(PROJECT_PLANS[s.key]?.length, s.key);
  const start = new Date(2026, 10, 21, 10); // Saturday
  const due = new Date(2026, 11, 3, 12); // Thursday
  const tasks = planTasks("web", start, due);
  assert.equal(tasks.length, 5);
  assert.equal(tasks.at(-1)!.dueAt.getDate(), 3);
  assert.equal(tasks.at(-1)!.dueAt.getHours(), 17);
  for (let i = 1; i < tasks.length; i++) assert.ok(tasks[i].dueAt >= tasks[i - 1].dueAt);
});

test("no step is due on a Friday, and two weeks is the default", () => {
  const start = new Date(2026, 10, 21, 10);
  const tasks = planTasks("video", start, null);
  assert.ok(tasks.every((t) => t.dueAt.getDay() !== 5));
  assert.equal(tasks.at(-1)!.dueAt.getDate(), 5); // 21 Nov + 14 days
  assert.equal(planTasks("unknown", start).length, PROJECT_PLANS.video.length);
});
