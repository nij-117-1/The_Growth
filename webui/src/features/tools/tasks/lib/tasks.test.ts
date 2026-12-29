// src/features/tools/tasks/lib/tasks.test.ts
/** Tests for pure task logic: normalising stored data, views, sorting, search and completion. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task, TaskFilter } from "../types";
import {
  createTask,
  filterTasks,
  formatDueDate,
  normalizeTasks,
  searchTasks,
  sortOpenTasks,
  sortTasks,
  subtaskProgress,
  toggleTaskCompletion,
} from "./tasks";

const TODAY = "2026-12-28";
const NOW_ISO = "2026-12-20T09:00:00.000Z";

function task(id: string, patch: Partial<Task> = {}): Task {
  return {
    id,
    title: `Task ${id}`,
    notes: "",
    dueDate: null,
    priority: 4,
    projectId: null,
    labelIds: [],
    subtasks: [],
    recurrence: "none",
    reminderAt: null,
    completed: false,
    completedAt: null,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    ...patch,
  };
}

const ids = (list: Task[]) => list.map((item) => item.id);

const fixture: Task[] = [
  task("overdue", { dueDate: "2026-12-20" }),
  task("today", { dueDate: TODAY }),
  task("future", { dueDate: "2027-01-05" }),
  task("nodate"),
  task("done", { completed: true, completedAt: "2026-12-27T10:00:00.000Z", dueDate: "2026-12-27" }),
  task("work", { dueDate: TODAY, projectId: "p-work", labelIds: ["l-phone"] }),
];

test("inbox shows every open task, sorted by due date with no date last", () => {
  assert.deepEqual(ids(filterTasks(fixture, { view: "inbox", projectId: null, labelId: null }, TODAY)), [
    "overdue",
    "today",
    "work",
    "future",
    "nodate",
  ]);
});

test("today shows overdue and due-today open tasks only", () => {
  const list = filterTasks(fixture, { view: "today", projectId: null, labelId: null }, TODAY);
  assert.deepEqual(ids(list).sort(), ["overdue", "today", "work"]);
});

test("upcoming shows only tasks due after today", () => {
  const list = filterTasks(fixture, { view: "upcoming", projectId: null, labelId: null }, TODAY);
  assert.deepEqual(ids(list), ["future"]);
});

test("completed shows finished tasks, newest completion first", () => {
  const more = [
    ...fixture,
    task("older", { completed: true, completedAt: "2026-12-01T00:00:00.000Z" }),
    task("newer", { completed: true, completedAt: "2026-12-26T00:00:00.000Z" }),
  ];
  const list = filterTasks(more, { view: "completed", projectId: null, labelId: null }, TODAY);
  assert.deepEqual(ids(list), ["done", "newer", "older"]);
});

test("empty list gives empty results for every view", () => {
  for (const view of ["inbox", "today", "upcoming", "completed"] as const) {
    assert.deepEqual(filterTasks([], { view, projectId: null, labelId: null }, TODAY), []);
  }
});

test("project and label scope narrow any view", () => {
  const byProject: TaskFilter = { view: "inbox", projectId: "p-work", labelId: null };
  assert.deepEqual(ids(filterTasks(fixture, byProject, TODAY)), ["work"]);
  const byLabel: TaskFilter = { view: "today", projectId: null, labelId: "l-phone" };
  assert.deepEqual(ids(filterTasks(fixture, byLabel, TODAY)), ["work"]);
  const none: TaskFilter = { view: "inbox", projectId: "p-missing", labelId: null };
  assert.deepEqual(filterTasks(fixture, none, TODAY), []);
});

test("sortOpenTasks breaks ties by priority then creation time", () => {
  const sorted = sortOpenTasks([
    task("p4-old", { dueDate: TODAY, priority: 4, createdAt: "2026-01-01T00:00:00.000Z" }),
    task("p1", { dueDate: TODAY, priority: 1 }),
    task("p4-new", { dueDate: TODAY, priority: 4, createdAt: "2026-06-01T00:00:00.000Z" }),
  ]);
  assert.deepEqual(ids(sorted), ["p1", "p4-old", "p4-new"]);
});

test("normalizeTasks rejects non-arrays and unusable entries", () => {
  assert.deepEqual(normalizeTasks(null), []);
  assert.deepEqual(normalizeTasks("tasks"), []);
  const cleaned = normalizeTasks([
    null,
    "string",
    { title: "no id" },
    { id: "x" },
    { id: "blank", title: "   " },
    { id: "ok", title: "  Keep me  " },
  ]);
  assert.deepEqual(ids(cleaned), ["ok"]);
  assert.equal(cleaned[0].title, "Keep me");
});

test("normalizeTasks repairs bad fields to safe defaults", () => {
  const [repaired] = normalizeTasks([
    {
      id: "a",
      title: "Repair",
      dueDate: "28/12/2026",
      priority: 9,
      recurrence: "hourly",
      reminderAt: "not a date",
      completed: "yes",
      completedAt: "2026-12-01T00:00:00.000Z",
      subtasks: [{ id: "s1", title: "ok", completed: true }, { id: "s2" }],
      labelIds: ["l1", 3, null],
      notes: 12,
    },
  ]);
  assert.equal(repaired.dueDate, null);
  assert.equal(repaired.priority, 4);
  assert.equal(repaired.recurrence, "none");
  assert.equal(repaired.reminderAt, null);
  assert.equal(repaired.completed, false);
  assert.equal(repaired.completedAt, null);
  assert.deepEqual(repaired.subtasks, [{ id: "s1", title: "ok", completed: true }]);
  assert.deepEqual(repaired.labelIds, ["l1"]);
  assert.equal(repaired.notes, "");
});

test("normalizeTasks drops due dates that are not real calendar days", () => {
  const [a, b, c] = normalizeTasks([
    { id: "a", title: "x", dueDate: "2027-02-30" },
    { id: "b", title: "x", dueDate: "2027-13-01" },
    { id: "c", title: "x", dueDate: "2028-02-29" },
  ]);
  assert.equal(a.dueDate, null);
  assert.equal(b.dueDate, null);
  assert.equal(c.dueDate, "2028-02-29");
});

test("normalizeTasks keeps valid note sources and drops incomplete ones", () => {
  const [withSource] = normalizeTasks([
    {
      id: "a",
      title: "From note",
      source: { type: "note", path: "Projects/Plan.md", key: "t-1", text: "Ship", checked: true },
    },
  ]);
  assert.deepEqual(withSource.source, { type: "note", path: "Projects/Plan.md", key: "t-1", text: "Ship", checked: true });
  const [noSource] = normalizeTasks([{ id: "b", title: "x", source: { type: "note", path: "", key: "k" } }]);
  assert.equal(noSource.source, undefined);
});

test("toggleTaskCompletion completes a normal task and reopening clears completion", () => {
  const now = new Date("2026-12-28T12:00:00.000Z");
  const done = toggleTaskCompletion(task("a", { dueDate: TODAY }), TODAY, now);
  assert.equal(done.completed, true);
  assert.equal(done.completedAt, now.toISOString());
  const reopened = toggleTaskCompletion(done, TODAY, now);
  assert.equal(reopened.completed, false);
  assert.equal(reopened.completedAt, null);
});

test("completing a repeating task moves it to the next occurrence and keeps it open", () => {
  const now = new Date("2026-12-28T12:00:00.000Z");
  const recurring = task("r", {
    dueDate: TODAY,
    recurrence: "weekly",
    subtasks: [{ id: "s", title: "step", completed: true }],
    reminderAt: new Date(2026, 11, 28, 8, 15).toISOString(),
  });
  const next = toggleTaskCompletion(recurring, TODAY, now);
  assert.equal(next.completed, false);
  assert.equal(next.dueDate, "2027-01-04");
  assert.deepEqual(next.subtasks, [{ id: "s", title: "step", completed: false }]);
  assert.equal(next.reminderAt, new Date(2027, 0, 4, 8, 15).toISOString());
  assert.equal(next.lastDoneAt, now.toISOString());
});

test("a repeating task that is far overdue lands on a future day", () => {
  const overdue = task("r", { dueDate: "2026-12-01", recurrence: "daily" });
  assert.equal(toggleTaskCompletion(overdue, TODAY).dueDate, "2026-12-29");
});

test("subtaskProgress counts done and total subtasks", () => {
  const progress = subtaskProgress(
    task("a", {
      subtasks: [
        { id: "1", title: "a", completed: true },
        { id: "2", title: "b", completed: false },
      ],
    })
  );
  assert.deepEqual(progress, { done: 1, total: 2 });
  assert.deepEqual(subtaskProgress(task("none")), { done: 0, total: 0 });
});

test("searchTasks matches title, notes and subtasks without case, and an empty query returns all", () => {
  const list = [
    task("title", { title: "Buy Milk" }),
    task("notes", { notes: "call the MILKMAN" }),
    task("sub", { subtasks: [{ id: "s", title: "get milk", completed: false }] }),
    task("other", { title: "Walk dog" }),
  ];
  assert.deepEqual(ids(searchTasks(list, "milk")), ["title", "notes", "sub"]);
  assert.deepEqual(ids(searchTasks(list, "  ")), ["title", "notes", "sub", "other"]);
  assert.deepEqual(searchTasks(list, "zzz"), []);
});

test("sortTasks orders by the chosen key and smart keeps the given order", () => {
  const list = [
    task("b", { title: "banana", priority: 2, dueDate: "2027-01-01", createdAt: "2026-01-01T00:00:00.000Z" }),
    task("a", { title: "Apple", priority: 1, dueDate: null, createdAt: "2026-03-01T00:00:00.000Z" }),
    task("c", { title: "cherry", priority: 3, dueDate: "2026-12-30", createdAt: "2026-02-01T00:00:00.000Z" }),
  ];
  assert.deepEqual(ids(sortTasks(list, "smart")), ["b", "a", "c"]);
  assert.deepEqual(ids(sortTasks(list, "due")), ["c", "b", "a"]);
  assert.deepEqual(ids(sortTasks(list, "priority")), ["a", "b", "c"]);
  assert.deepEqual(ids(sortTasks(list, "added")), ["a", "c", "b"]);
  assert.deepEqual(ids(sortTasks(list, "title")), ["a", "b", "c"]);
});

test("formatDueDate labels today and overdue days", () => {
  assert.equal(formatDueDate(TODAY, TODAY), "Today");
  assert.ok(formatDueDate("2026-12-20", TODAY).startsWith("Overdue · "));
  assert.ok(!formatDueDate("2027-01-05", TODAY).startsWith("Overdue"));
});

test("createTask trims the title and starts open with no date when none given", () => {
  const created = createTask({
    title: "  Water plants ",
    dueDate: null,
    priority: 3,
    now: new Date("2026-12-20T09:00:00.000Z"),
  });
  assert.equal(created.title, "Water plants");
  assert.equal(created.dueDate, null);
  assert.equal(created.priority, 3);
  assert.equal(created.completed, false);
  assert.equal(created.projectId, null);
  assert.equal(created.createdAt, "2026-12-20T09:00:00.000Z");
});
