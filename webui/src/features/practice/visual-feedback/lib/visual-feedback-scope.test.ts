// src/features/practice/visual-feedback/lib/visual-feedback-scope.test.ts
/**
 * Skill-scope rule for saved critiques, and the empty and error paths. Pure, so it runs in plain
 * Node. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/visual-feedback/lib/visual-feedback-scope.test.ts')"
 *
 * store.ts imports "server-only", so the read path is checked through the same filter it applies:
 * readEntries keeps entries where inMasterSubjectScope(entry, scope) is true.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope, type MasterSubjectScope } from "../../../master-subject/lib/scope";
import { normalizeEntries } from "./normalize";
import { newestFirst, summarise } from "./stats";
import { validateInput } from "./validate";
import type { VisualFeedbackEntry } from "../types";

const SUBJECT_A = "subject-a";
const SUBJECT_B = "subject-b";

function stored(id: string, createdAt: string, masterSubjectId?: string): VisualFeedbackEntry {
  return {
    id,
    createdAt,
    skill: "Figure drawing",
    focus: "",
    level: "beginner",
    kind: "creative",
    rubricId: "creative",
    overall: "A sketch.",
    criteria: [{ key: "proportion", label: "Proportion", observation: "ok", rating: 4 }],
    strengths: [],
    fixes: [],
    drill: "",
    cannotTell: "",
    ...(masterSubjectId ? { masterSubjectId } : {}),
  };
}

/** Same filter as store.readEntries: keep what is in scope, newest first. */
function visibleUnder(all: VisualFeedbackEntry[], scope: MasterSubjectScope): VisualFeedbackEntry[] {
  return newestFirst(all.filter((entry) => inMasterSubjectScope(entry, scope)));
}

const ALL = [
  stored("a1", "2026-01-01T00:00:00.000Z", SUBJECT_A),
  stored("a2", "2026-01-03T00:00:00.000Z", SUBJECT_A),
  stored("b1", "2026-01-02T00:00:00.000Z", SUBJECT_B),
];

test("happy path: a critique shows only under the subject it was saved in", () => {
  const underA = visibleUnder(ALL, { activeId: SUBJECT_A, legacyId: SUBJECT_A });
  const underB = visibleUnder(ALL, { activeId: SUBJECT_B, legacyId: SUBJECT_A });
  assert.deepEqual(underA.map((e) => e.id), ["a2", "a1"]);
  assert.deepEqual(underB.map((e) => e.id), ["b1"]);
});

test("skill rule: a critique saved under one subject does not appear under another", () => {
  const underB = visibleUnder(ALL, { activeId: SUBJECT_B, legacyId: SUBJECT_A });
  assert.equal(underB.some((e) => e.id === "a1" || e.id === "a2"), false);
});

test("untagged records from before subjects belong to the oldest subject only", () => {
  const legacy = stored("old", "2025-06-01T00:00:00.000Z");
  assert.equal(inMasterSubjectScope(legacy, { activeId: SUBJECT_A, legacyId: SUBJECT_A }), true);
  assert.equal(inMasterSubjectScope(legacy, { activeId: SUBJECT_B, legacyId: SUBJECT_A }), false);
});

test("empty state: no critiques gives an empty list and a zero summary", () => {
  const scope = { activeId: SUBJECT_A, legacyId: SUBJECT_A };
  assert.deepEqual(visibleUnder([], scope), []);
  const summary = summarise(visibleUnder([], scope));
  assert.equal(summary.count, 0);
  assert.equal(summary.lastAt, null);
  assert.equal(summary.averageRatingLast3, null);
  assert.equal(summary.weakestCriterion, null);
});

test("no active subject: nothing is in scope, so nothing is read or deleted", () => {
  assert.deepEqual(visibleUnder(ALL, { activeId: null, legacyId: SUBJECT_A }), []);
});

test("error path: a missing skill or level is refused before any model call", () => {
  const noSkill = validateInput({ skill: "   ", focus: "", level: "beginner", thumbnail: "" });
  assert.equal(noSkill.ok, false);
  const noLevel = validateInput({ skill: "Figure drawing", focus: "", level: "expert", thumbnail: "" });
  assert.equal(noLevel.ok, false);
});

test("stored junk is dropped, not shown", () => {
  const cleaned = normalizeEntries([null, "x", { id: "", createdAt: "nope" }, stored("ok", "2026-01-04T00:00:00.000Z", SUBJECT_A)]);
  assert.deepEqual(cleaned.map((e) => e.id), ["ok"]);
});
