// src/features/practice/visual-feedback/lib/store.test.ts
/**
 * Storage rules for saved critiques: owner separation, subject scope, the per-subject cap, and
 * delete scope. Uses the real JSON user-data store under the temp DATA_DIR set by the runner.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/practice/visual-feedback/lib/store.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addEntry, readEntries, removeEntry } from "./store";
import { MAX_ENTRIES, type VisualFeedbackEntry } from "../types";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";

const SUBJECT_A = "subj-a";
const SUBJECT_B = "subj-b";
const SCOPE_A: MasterSubjectScope = { activeId: SUBJECT_A, legacyId: SUBJECT_A };
const SCOPE_B: MasterSubjectScope = { activeId: SUBJECT_B, legacyId: SUBJECT_A };
const NO_SUBJECT: MasterSubjectScope = { activeId: null, legacyId: null };

let counter = 0;
/** Unique username per test so tests sharing one DATA_DIR cannot see each other's files. */
function user(label: string): string {
  counter += 1;
  return `${label}-${counter}`;
}

function critique(id: string, createdAt: string): VisualFeedbackEntry {
  return {
    id,
    createdAt,
    skill: "Figure drawing",
    focus: "",
    level: "beginner",
    kind: "creative",
    rubricId: "creative",
    overall: "A sketch.",
    criteria: [{ key: "proportion", label: "Proportion", observation: "ok", rating: 3 }],
    strengths: [],
    fixes: [],
    drill: "",
    cannotTell: "",
  };
}

function minuteIso(minute: number): string {
  return new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
}

test("empty state: a new learner has no critiques under any subject", async () => {
  const u = user("empty");
  assert.deepEqual(await readEntries(u, SCOPE_A), []);
  assert.deepEqual(await readEntries(u, NO_SUBJECT), []);
});

test("happy path: a saved critique is read back newest first under its subject", async () => {
  const u = user("happy");
  await addEntry(u, SCOPE_A, critique("first", minuteIso(1)));
  await addEntry(u, SCOPE_A, critique("second", minuteIso(2)));
  const list = await readEntries(u, SCOPE_A);
  assert.deepEqual(list.map((e) => e.id), ["second", "first"]);
  assert.equal(list[0].masterSubjectId, SUBJECT_A);
});

test("subject scope: a critique saved under A does not show under B, and B's does not show under A", async () => {
  const u = user("scope");
  await addEntry(u, SCOPE_A, critique("a1", minuteIso(1)));
  await addEntry(u, SCOPE_B, critique("b1", minuteIso(2)));
  assert.deepEqual((await readEntries(u, SCOPE_A)).map((e) => e.id), ["a1"]);
  assert.deepEqual((await readEntries(u, SCOPE_B)).map((e) => e.id), ["b1"]);
});

test("owner scope: one learner's critiques are never visible to another learner", async () => {
  const alice = user("alice");
  const bob = user("bob");
  await addEntry(alice, SCOPE_A, critique("alice-1", minuteIso(1)));
  assert.deepEqual(await readEntries(bob, SCOPE_A), []);
  assert.deepEqual((await readEntries(alice, SCOPE_A)).map((e) => e.id), ["alice-1"]);
});

test("error path: saving with no active subject is refused and writes nothing", async () => {
  const u = user("nosubject");
  await assert.rejects(addEntry(u, NO_SUBJECT, critique("x", minuteIso(1))), /Choose a master subject first/);
  assert.deepEqual(await readEntries(u, SCOPE_A), []);
});

test("error path: an unsafe username is refused, so user data cannot escape its folder", async () => {
  await assert.rejects(readEntries("../etc", SCOPE_A), /Invalid username/);
  await assert.rejects(addEntry("..", SCOPE_A, critique("x", minuteIso(1))), /Invalid username/);
});

test("cap: each subject keeps at most MAX_ENTRIES, dropping its own oldest, and leaves other subjects alone", async () => {
  const u = user("cap");
  await addEntry(u, SCOPE_B, critique("b-keep", minuteIso(0)));
  for (let i = 1; i <= MAX_ENTRIES + 1; i += 1) {
    await addEntry(u, SCOPE_A, critique(`a-${i}`, minuteIso(i)));
  }
  const underA = await readEntries(u, SCOPE_A);
  assert.equal(underA.length, MAX_ENTRIES);
  assert.equal(underA[0].id, `a-${MAX_ENTRIES + 1}`);
  assert.equal(underA.some((e) => e.id === "a-1"), false);
  assert.deepEqual((await readEntries(u, SCOPE_B)).map((e) => e.id), ["b-keep"]);
});

test("delete: removing an id under A deletes it, and does not touch B's record with the same id", async () => {
  const u = user("delete");
  await addEntry(u, SCOPE_A, critique("same", minuteIso(1)));
  await addEntry(u, SCOPE_B, critique("same", minuteIso(2)));
  await removeEntry(u, SCOPE_A, "same");
  assert.deepEqual(await readEntries(u, SCOPE_A), []);
  assert.deepEqual((await readEntries(u, SCOPE_B)).map((e) => e.id), ["same"]);
});

test("delete: removing an id that does not exist changes nothing", async () => {
  const u = user("delete-missing");
  await addEntry(u, SCOPE_A, critique("keep", minuteIso(1)));
  await removeEntry(u, SCOPE_A, "nope");
  assert.deepEqual((await readEntries(u, SCOPE_A)).map((e) => e.id), ["keep"]);
});
