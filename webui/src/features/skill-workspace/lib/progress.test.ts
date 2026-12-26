/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/progress.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "../../activity-log/types";
import { skillEntries } from "./progress";

const entry = (key: string, masterSubjectId?: string | null): ActivityEntry => ({
  key, day: "2026-03-10", at: null, source: "tasks", area: "discipline", proof: "self", label: "Task", masterSubjectId,
});

test("a skill counts only its own tagged work", () => {
  const log = [entry("a1", "s1"), entry("b1", "s2"), entry("a2", "s1")];
  assert.deepEqual(skillEntries(log, "s1", "s1").map((e) => e.key), ["a1", "a2"]);
  assert.deepEqual(skillEntries(log, "s2", "s1").map((e) => e.key), ["b1"]);
});

test("untagged older work counts for the first skill only", () => {
  const log = [entry("old"), entry("null", null), entry("new", "s2")];
  assert.deepEqual(skillEntries(log, "s1", "s1").map((e) => e.key), ["old", "null"]);
  assert.deepEqual(skillEntries(log, "s2", "s1").map((e) => e.key), ["new"]);
});
