// src/features/tools/tasks/lib/task-ops.test.ts
/**
 * Tests for the per-task operations that the browser and the server both apply.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/tools/tasks/lib/task-ops.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task, TaskDocument } from "../types";
import { applyTaskOp, TaskOpsSchema } from "./task-ops";

const NOW = "2026-12-20T09:00:00.000Z";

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
    createdAt: NOW,
    updatedAt: NOW,
    ...patch,
  };
}

const DOC: TaskDocument = {
  tasks: [task("a"), task("b", { projectId: "p1", labelIds: ["l1"] })],
  projects: [{ id: "p1", name: "Home", createdAt: NOW }],
  labels: [{ id: "l1", name: "bills", createdAt: NOW }],
};

test("taskPatch changes only the named fields of one task", () => {
  const next = applyTaskOp(DOC, { type: "taskPatch", id: "a", patch: { dueDate: "2026-12-21", updatedAt: NOW } });
  assert.equal(next.tasks[0].dueDate, "2026-12-21");
  assert.equal(next.tasks[0].title, "Task a");
  assert.equal(next.tasks[1], DOC.tasks[1]);
});

test("taskPatch cannot change the id or creation time", () => {
  const next = applyTaskOp(DOC, {
    type: "taskPatch",
    id: "a",
    patch: { id: "x", createdAt: "1999-01-01T00:00:00.000Z" } as Partial<Task>,
  });
  assert.equal(next.tasks[0].id, "a");
  assert.equal(next.tasks[0].createdAt, NOW);
});

test("taskPatch for a missing task changes nothing", () => {
  assert.equal(applyTaskOp(DOC, { type: "taskPatch", id: "missing", patch: { completed: true } }), DOC);
});

test("two tabs editing different tasks both survive", () => {
  // Tab A completes task a; tab B (with a stale copy) renames task b. Each operation names one record.
  const afterA = applyTaskOp(DOC, { type: "taskPatch", id: "a", patch: { completed: true, completedAt: NOW } });
  const afterB = applyTaskOp(afterA, { type: "taskPatch", id: "b", patch: { title: "Pay rent" } });
  assert.equal(afterB.tasks.find((item) => item.id === "a")?.completed, true);
  assert.equal(afterB.tasks.find((item) => item.id === "b")?.title, "Pay rent");
});

test("taskAdd puts the task first and replaces a task with the same id", () => {
  const added = applyTaskOp(DOC, { type: "taskAdd", task: task("c") });
  assert.deepEqual(added.tasks.map((item) => item.id), ["c", "a", "b"]);
  const replaced = applyTaskOp(added, { type: "taskAdd", task: task("c", { title: "Again" }) });
  assert.equal(replaced.tasks.filter((item) => item.id === "c").length, 1);
});

test("taskAdd with an unusable task is ignored", () => {
  assert.equal(applyTaskOp(DOC, { type: "taskAdd", task: { id: "z", title: "   " } as unknown as Task }), DOC);
});

test("taskRemove removes only that task", () => {
  const next = applyTaskOp(DOC, { type: "taskRemove", id: "a" });
  assert.deepEqual(next.tasks.map((item) => item.id), ["b"]);
});

test("removing a project clears it from tasks; removing a label does the same", () => {
  const noProject = applyTaskOp(DOC, { type: "projectRemove", id: "p1" });
  assert.equal(noProject.projects.length, 0);
  assert.equal(noProject.tasks.find((item) => item.id === "b")?.projectId, null);

  const noLabel = applyTaskOp(DOC, { type: "labelRemove", id: "l1" });
  assert.equal(noLabel.labels.length, 0);
  assert.deepEqual(noLabel.tasks.find((item) => item.id === "b")?.labelIds, []);
});

test("projectSave renames in place and adds new projects at the end", () => {
  const renamed = applyTaskOp(DOC, { type: "projectSave", project: { id: "p1", name: "House", createdAt: NOW } });
  assert.equal(renamed.projects.length, 1);
  assert.equal(renamed.projects[0].name, "House");
  const added = applyTaskOp(DOC, { type: "projectSave", project: { id: "p2", name: "Work", createdAt: NOW } });
  assert.deepEqual(added.projects.map((item) => item.name), ["Home", "Work"]);
});

test("labelSave with a blank name is ignored", () => {
  assert.equal(applyTaskOp(DOC, { type: "labelSave", label: { id: "l2", name: "  ", createdAt: NOW } }), DOC);
});

test("the server schema rejects unknown operation types and oversized batches", () => {
  assert.equal(TaskOpsSchema.safeParse([{ type: "wipeAll" }]).success, false);
  assert.equal(TaskOpsSchema.safeParse([{ type: "taskRemove", id: "a" }]).success, true);
  const tooMany = Array.from({ length: 101 }, () => ({ type: "taskRemove", id: "a" }));
  assert.equal(TaskOpsSchema.safeParse(tooMany).success, false);
});
