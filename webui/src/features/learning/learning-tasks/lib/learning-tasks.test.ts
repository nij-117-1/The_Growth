/**
 * Tests for the Learning Tasks list rules: normalising saved and drafted data, the skill scope, adding
 * generated tasks, title checks, moving, and sorting. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/learning-tasks/lib/learning-tasks.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope } from "../../../master-subject/lib/scope";
import {
  appendTasks,
  describeAppend,
  listHistory,
  moveTask,
  normalizeDraft,
  normalizeList,
  sortTasks,
  validateTaskTitle,
  TASK_FORM_DEFAULTS,
} from "./learning-tasks";
import type { GuideTask, LearningTask } from "../types";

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

const candidate: GuideTask = {
  title: "Build a CRUD API",
  description: "Done when: the API returns 201 on create.",
  difficulty: "Easy",
  learningOutcomes: ["routing"],
  estimatedHours: 3,
};

test("normalizeList keeps valid saved tasks and drops entries without an id or a usable record", () => {
  const saved = normalizeList([
    { id: "a", title: " Write tests ", done: true, addedAt: "2026-12-20T10:00:00.000Z", masterSubjectId: "s1" },
    { title: "No id" },
    "not a record",
    null,
    { id: "b", description: "Only a description" },
  ]);
  assert.equal(saved.length, 2);
  assert.equal(saved[0].title, "Write tests");
  assert.equal(saved[0].done, true);
  assert.equal(saved[0].masterSubjectId, "s1");
  assert.equal(saved[1].title, "Untitled task");
  assert.equal(saved[1].done, false);
});

test("normalizeList returns an empty list for stored data that is not a list", () => {
  assert.deepEqual(normalizeList(null), []);
  assert.deepEqual(normalizeList({ id: "a", title: "not a list" }), []);
});

test("a task tagged with another subject is not in the active subject's scope", () => {
  const tasks = normalizeList([
    { id: "a", title: "Python task", masterSubjectId: "python" },
    { id: "b", title: "Rust task", masterSubjectId: "rust" },
    { id: "c", title: "Untagged task" },
  ]);
  const scope = { activeId: "python", legacyId: "python" };
  const visible = tasks.filter((item) => inMasterSubjectScope(item, scope)).map((item) => item.title);
  assert.deepEqual(visible, ["Python task", "Untagged task"]);
});

test("normalizeDraft returns the defaults when nothing is saved (empty state)", () => {
  const draft = normalizeDraft(null);
  assert.deepEqual(draft.form, TASK_FORM_DEFAULTS);
  assert.equal(draft.batch, null);
});

test("normalizeDraft clamps the count and resets an unknown level", () => {
  const draft = normalizeDraft({ form: { subject: "FastAPI", goal: "APIs", currentLevel: "Guru", count: 99 } });
  assert.equal(draft.form.subject, "FastAPI");
  assert.equal(draft.form.currentLevel, TASK_FORM_DEFAULTS.currentLevel);
  assert.equal(draft.form.count, 10);
});

test("normalizeDraft drops a saved batch with no usable tasks (error path for bad stored data)", () => {
  const draft = normalizeDraft({ batch: { mentorFeedback: "Good", tasks: [{}, "x"] } });
  assert.equal(draft.batch, null);
});

test("listHistory joins titles one per line and trims the oldest when over the limit", () => {
  const list = [task({ id: "1", title: "First" }), task({ id: "2", title: "Second" }), task({ id: "3", title: "Third" })];
  assert.equal(listHistory(list), "First\nSecond\nThird");
  assert.equal(listHistory(list, 13), "Second\nThird");
  assert.equal(listHistory([], 5), "");
});

test("appendTasks adds new tasks as open and skips a title already on the list", () => {
  const existing = [task({ id: "1", title: "build a crud api", done: true })];
  const result = appendTasks(existing, [candidate, { ...candidate, title: "  Build a CRUD API " }], {
    now: "2026-12-27T09:00:00.000Z",
    newId: () => "new-1",
  });
  assert.equal(result.added, 0);
  assert.equal(result.skipped, 2);
  assert.equal(result.tasks.length, 1);

  const fresh = appendTasks([], [candidate], { now: "2026-12-27T09:00:00.000Z", newId: () => "new-1" });
  assert.equal(fresh.added, 1);
  assert.deepEqual(
    { id: fresh.tasks[0].id, done: fresh.tasks[0].done, addedAt: fresh.tasks[0].addedAt },
    { id: "new-1", done: false, addedAt: "2026-12-27T09:00:00.000Z" },
  );
});

test("describeAppend explains the result, including the nothing-added case", () => {
  assert.equal(describeAppend(2, 0), "Added 2 tasks to your list.");
  assert.equal(describeAppend(1, 1), "Added 1 task to your list. 1 was already there.");
  assert.equal(describeAppend(0, 2), "Those tasks are already in your list.");
});

test("validateTaskTitle accepts a new name and rejects empty, too long, and duplicate names", () => {
  const list = [task({ id: "1", title: "Read the docs" }), task({ id: "2", title: "Write tests" })];
  assert.equal(validateTaskTitle("Ship it", list, ""), null);
  assert.equal(validateTaskTitle("   ", list, ""), "Task name can't be empty.");
  assert.match(validateTaskTitle("x".repeat(201), list, "") ?? "", /200 characters or fewer/);
  assert.equal(validateTaskTitle("read the docs", list, "2"), "Another task on your list already has this name.");
  // Renaming a task to its own name is allowed.
  assert.equal(validateTaskTitle("Read the docs", list, "1"), null);
});

test("moveTask swaps with the neighbour and leaves the list unchanged at an edge", () => {
  const list = [task({ id: "1", title: "A" }), task({ id: "2", title: "B" }), task({ id: "3", title: "C" })];
  assert.deepEqual(moveTask(list, "2", -1).map((item) => item.id), ["2", "1", "3"]);
  assert.deepEqual(moveTask(list, "1", -1), list);
  assert.deepEqual(moveTask(list, "3", 1), list);
  assert.deepEqual(moveTask(list, "missing", 1), list);
});

test("moveTask skips a task that is waiting for undo", () => {
  const list = [task({ id: "1", title: "A" }), task({ id: "2", title: "B" }), task({ id: "3", title: "C" })];
  const moved = moveTask(list, "1", 1, new Set(["2"]));
  // The hidden task keeps its slot, and task 1 swaps with the next visible one (task 3).
  assert.deepEqual(moved.map((item) => item.id), ["3", "2", "1"]);
});

test("sortTasks changes only the display order and never the stored list", () => {
  const list = [
    task({ id: "1", title: "Old open", addedAt: "2026-12-01T00:00:00.000Z" }),
    task({ id: "2", title: "New done", done: true, addedAt: "2026-12-20T00:00:00.000Z" }),
    task({ id: "3", title: "New open", addedAt: "2026-12-25T00:00:00.000Z" }),
  ];
  const before = list.map((item) => item.id).join();
  assert.deepEqual(sortTasks(list, "open-first").map((item) => item.id), ["1", "3", "2"]);
  assert.deepEqual(sortTasks(list, "newest").map((item) => item.id), ["3", "2", "1"]);
  assert.equal(sortTasks(list, "saved"), list);
  assert.equal(list.map((item) => item.id).join(), before);
});
