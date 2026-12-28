/**
 * One row per skill for the Overview. Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/skill-overview.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "../../activity-log/types";
import { skillRows } from "./skill-overview";

const TODAY = "2026-12-28";
const entry = (day: string, masterSubjectId: string | null, proof: ActivityEntry["proof"] = "measured"): ActivityEntry =>
  ({ key: `${day}-${masterSubjectId}`, day, at: null, source: "tasks", area: "discipline", proof, label: "Task", masterSubjectId }) as ActivityEntry;

const subjects = [
  { id: "guitar", name: "Guitar", kind: "creative", profile: { goal: "  Play one song  " } },
  { id: "karate", name: "Karate", kind: "physical", profile: {} },
];

test("each skill gets its own status, level and trimmed goal", () => {
  const rows = skillRows(subjects, [entry(TODAY, "guitar"), entry("2026-11-01", "karate")], null, TODAY);
  assert.equal(rows[0].status?.state, "active");
  assert.equal(rows[0].goal, "Play one song");
  assert.equal(rows[0].xp, 30);
  assert.equal(rows[1].status?.state, "idle");
  assert.equal(rows[1].goal, "");
});

test("a skill with no work is new, at level 1 with 0 XP", () => {
  const [row] = skillRows([subjects[1]], [], null, TODAY);
  assert.equal(row.status?.state, "new");
  assert.deepEqual([row.level, row.xp], [1, 0]);
});

test("an unreadable log gives unknown status, not new", () => {
  const [row] = skillRows(subjects, null, null, TODAY);
  assert.equal(row.status, null);
});
