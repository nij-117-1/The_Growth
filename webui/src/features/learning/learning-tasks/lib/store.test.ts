/**
 * Tests for the Learning Tasks store: per-user files, per-master-subject scope, the saved draft, and
 * the rule that tasks under other subjects are kept exactly as stored. Uses a temporary DATA_DIR
 * (set by the test runner). Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/learning-tasks/lib/store.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { GenerateDraft, LearningTask } from "../types";
import { readGenerateDraft, readTaskList, updateTaskList, writeGenerateDraft, writeTaskList } from "./store";
import { TASK_FORM_DEFAULTS } from "./learning-tasks";

const PYTHON: MasterSubjectScope = { activeId: "python", legacyId: "python" };
const RUST: MasterSubjectScope = { activeId: "rust", legacyId: "python" };
const NO_SUBJECT: MasterSubjectScope = { activeId: null, legacyId: null };

function task(overrides: Partial<LearningTask> & { id: string; title: string }): LearningTask {
  return {
    description: "",
    difficulty: "",
    learningOutcomes: [],
    estimatedHours: null,
    done: false,
    addedAt: "2026-12-20T10:00:00.000Z",
    ...overrides,
  };
}

const emptyDraft: GenerateDraft = { form: TASK_FORM_DEFAULTS, batch: null };

test("a new user with nothing saved gets an empty list and the default draft", async () => {
  const user = "store-empty-user";
  assert.deepEqual(await readTaskList(user, PYTHON), []);
  assert.deepEqual(await readGenerateDraft(user, PYTHON), emptyDraft);
});

test("tasks written under a subject are tagged with it and read back only under that subject", async () => {
  const user = "store-tag-user";
  await writeTaskList(user, [task({ id: "p1", title: "Parse CSV" })], PYTHON);

  const saved = await readTaskList(user, PYTHON);
  assert.deepEqual(saved.map((item) => [item.title, item.masterSubjectId]), [["Parse CSV", "python"]]);
  assert.deepEqual(await readTaskList(user, RUST), []);
});

test("an untagged (legacy) task belongs to the oldest subject", async () => {
  const user = "store-legacy-user";
  // Seed a record saved before master subjects existed, straight into the user's file.
  await writeUserData(user, "learning-tasks", [{ id: "old", title: "Old untagged task", done: false, addedAt: "2026-01-01T00:00:00.000Z" }]);

  assert.deepEqual((await readTaskList(user, PYTHON)).map((item) => item.title), ["Old untagged task"]);
  assert.deepEqual(await readTaskList(user, RUST), []);
});

test("updating one subject keeps the other subject's tasks exactly as stored", async () => {
  const user = "store-keep-user";
  const storedRust = { id: "r1", title: "Borrow checker", done: true, addedAt: "2026-12-10T00:00:00.000Z", masterSubjectId: "rust", extra: "kept" };
  await writeUserData(user, "learning-tasks", [storedRust]);

  await updateTaskList(user, PYTHON, (current) => [...current, task({ id: "p1", title: "Decorators" })]);

  const stored = await readUserData<unknown[]>(user, "learning-tasks", []);
  assert.deepEqual(stored[0], storedRust);
  assert.equal(stored.length, 2);
  assert.deepEqual((await readTaskList(user, RUST)).map((item) => item.title), ["Borrow checker"]);
});

test("writeTaskList replaces only the active subject's tasks, so a delete removes the task", async () => {
  const user = "store-delete-user";
  await writeTaskList(user, [task({ id: "p1", title: "Keep me" }), task({ id: "p2", title: "Delete me" })], PYTHON);
  await writeTaskList(user, [task({ id: "p1", title: "Keep me" })], PYTHON);
  assert.deepEqual((await readTaskList(user, PYTHON)).map((item) => item.id), ["p1"]);
});

test("a new task whose id already belongs to another subject is skipped, not moved", async () => {
  const user = "store-clash-user";
  await writeUserData(user, "learning-tasks", [{ id: "shared", title: "Rust item", done: false, addedAt: "", masterSubjectId: "rust" }]);

  await updateTaskList(user, PYTHON, (current) => [...current, task({ id: "shared", title: "Python item" })]);

  assert.deepEqual((await readTaskList(user, PYTHON)).map((item) => item.title), []);
  assert.deepEqual((await readTaskList(user, RUST)).map((item) => item.title), ["Rust item"]);
});

test("updateTaskList refuses to write when no master subject is active, and writes nothing", async () => {
  const user = "store-nosubject-user";
  await assert.rejects(
    () => updateTaskList(user, NO_SUBJECT, () => [task({ id: "x", title: "Orphan" })]),
    /Choose a master subject first/,
  );
  assert.deepEqual(await readUserData<unknown[]>(user, "learning-tasks", []), []);
  assert.deepEqual(await readTaskList(user, NO_SUBJECT), []);
});

test("each user's list is separate, so one user cannot see another user's tasks", async () => {
  await writeTaskList("store-alice", [task({ id: "a1", title: "Alice's private task" })], PYTHON);
  assert.deepEqual(await readTaskList("store-bob", PYTHON), []);
  assert.deepEqual((await readTaskList("store-alice", PYTHON)).map((item) => item.title), ["Alice's private task"]);
});

test("a username that tries to escape the user folder is rejected", async () => {
  for (const bad of ["../other", "a/b", "..", ""]) {
    await assert.rejects(() => readTaskList(bad, PYTHON), /Invalid username for user data\./, `username ${JSON.stringify(bad)}`);
  }
});

test("the draft is saved per master subject and normalised on write", async () => {
  const user = "store-draft-user";
  const draft: GenerateDraft = {
    form: { subject: "FastAPI", goal: "Ship an API", currentLevel: "Guru", count: 99, instructions: "" },
    batch: { mentorFeedback: "Good start", tasks: [{ title: "Routes", description: "", difficulty: "Easy", learningOutcomes: [], estimatedHours: 2 }] },
  };
  await writeGenerateDraft(user, draft, PYTHON);

  const saved = await readGenerateDraft(user, PYTHON);
  assert.equal(saved.form.subject, "FastAPI");
  assert.equal(saved.form.currentLevel, TASK_FORM_DEFAULTS.currentLevel);
  assert.equal(saved.form.count, 10);
  assert.equal(saved.batch?.tasks[0].title, "Routes");

  assert.deepEqual(await readGenerateDraft(user, RUST), emptyDraft);
});
