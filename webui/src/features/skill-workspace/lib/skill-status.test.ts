/**
 * Skill status rules. Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/skill-status.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "../../activity-log/types";
import { daysBetween, skillStatus } from "./skill-status";

const TODAY = "2026-12-28";
const on = (day: string): ActivityEntry =>
  ({ key: `k-${day}`, day, at: null, source: "tasks", area: "discipline", proof: "self", label: "Task", masterSubjectId: null }) as ActivityEntry;

test("no work yet is new, with no last day", () => {
  assert.deepEqual(skillStatus([], TODAY), { state: "new", lastDay: null, week: 0, month: 0 });
});

test("work in the last 7 days, today included, is active", () => {
  const status = skillStatus([on("2026-12-28"), on("2026-12-21")], TODAY);
  assert.equal(status.state, "active");
  assert.equal(status.lastDay, "2026-12-28");
  assert.equal(status.week, 1);
  assert.equal(status.month, 2);
});

test("the edge of each band: 7 days is active, 8 days resting, 21 days resting, 22 days idle", () => {
  assert.equal(skillStatus([on("2026-12-21")], TODAY).state, "active");
  assert.equal(skillStatus([on("2026-12-20")], TODAY).state, "resting");
  assert.equal(skillStatus([on("2026-12-07")], TODAY).state, "resting");
  assert.equal(skillStatus([on("2026-12-06")], TODAY).state, "idle");
});

test("the latest entry decides the state, whatever the order of the log", () => {
  assert.equal(skillStatus([on("2026-11-01"), on("2026-12-27"), on("2026-10-01")], TODAY).lastDay, "2026-12-27");
});

test("an entry dated after today still counts as active", () => {
  assert.equal(skillStatus([on("2026-12-30")], TODAY).state, "active");
});

test("daysBetween counts whole calendar days across a month end", () => {
  assert.equal(daysBetween("2026-12-28", "2027-01-02"), 5);
});
