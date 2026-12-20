// src/features/tools/tasks/lib/note-sync.test.ts
/**
 * Tests for the note <-> task sync rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/tools/tasks/lib/note-sync.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { TaskDocument } from "../types";
import { reconcileNoteTasks, retargetNoteSources } from "./note-sync";

const EMPTY: TaskDocument = { tasks: [], projects: [], labels: [] };
const TODAY = "2026-12-20";
const NOW = new Date("2026-12-20T09:00:00.000Z");
const PATH = "Projects/Plan.md";

function sync(doc: TaskDocument, items: { key: string; text: string; checked: boolean }[]) {
  return reconcileNoteTasks(doc, PATH, items, TODAY, NOW);
}

test("a new to-do creates a linked task with date and priority from the text", () => {
  const result = sync(EMPTY, [{ key: "aaaa11", text: "Call Sam tomorrow p1", checked: false }]);
  assert.equal(result.created, 1);
  const task = result.doc.tasks[0];
  assert.equal(task.title, "Call Sam");
  assert.equal(task.dueDate, "2026-12-21");
  assert.equal(task.priority, 1);
  assert.deepEqual(task.source, { type: "note", path: PATH, key: "aaaa11", text: "Call Sam tomorrow p1", checked: false });
});

test("a to-do that is already ticked creates a completed task", () => {
  const task = sync(EMPTY, [{ key: "aaaa11", text: "Old thing", checked: true }]).doc.tasks[0];
  assert.equal(task.completed, true);
  assert.ok(task.completedAt);
});

test("syncing the same note twice changes nothing", () => {
  const items = [{ key: "aaaa11", text: "Write report", checked: false }];
  const first = sync(EMPTY, items);
  const second = sync(first.doc, items);
  assert.equal(second.changed, false);
  assert.equal(second.doc, first.doc);
  assert.equal(second.noteUpdates.length, 0);
});

test("ticking the box in the note completes the task", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: false }]);
  const second = sync(first.doc, [{ key: "aaaa11", text: "Write report", checked: true }]);
  assert.equal(second.doc.tasks[0].completed, true);
  assert.equal(second.doc.tasks[0].source?.checked, true);
  assert.equal(second.noteUpdates.length, 0);
});

test("completing the task elsewhere asks the note to tick the box", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: false }]);
  const done = { ...first.doc, tasks: [{ ...first.doc.tasks[0], completed: true, completedAt: NOW.toISOString() }] };
  const second = sync(done, [{ key: "aaaa11", text: "Write report", checked: false }]);
  assert.deepEqual(second.noteUpdates, [{ key: "aaaa11", checked: true }]);
  assert.equal(second.doc.tasks[0].source?.checked, true);
  // Once the note shows the tick, a further sync is quiet.
  const third = sync(second.doc, [{ key: "aaaa11", text: "Write report", checked: true }]);
  assert.equal(third.changed, false);
  assert.equal(third.noteUpdates.length, 0);
});

test("unticking the box in the note reopens a completed task", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: true }]);
  const second = sync(first.doc, [{ key: "aaaa11", text: "Write report", checked: false }]);
  assert.equal(second.doc.tasks[0].completed, false);
});

test("a repeating task stays open when ticked in the note, and the box is cleared again", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Water plants", checked: false }]);
  const repeating = { ...first.doc, tasks: [{ ...first.doc.tasks[0], recurrence: "daily" as const, dueDate: TODAY }] };
  const second = sync(repeating, [{ key: "aaaa11", text: "Water plants", checked: true }]);
  assert.equal(second.doc.tasks[0].completed, false);
  assert.notEqual(second.doc.tasks[0].dueDate, TODAY);
  assert.deepEqual(second.noteUpdates, [{ key: "aaaa11", checked: false }]);
});

test("editing the line text updates the title and keeps task-side edits otherwise", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: false }]);
  const edited = { ...first.doc, tasks: [{ ...first.doc.tasks[0], priority: 2 as const }] };
  const second = sync(edited, [{ key: "aaaa11", text: "Write final report", checked: false }]);
  assert.equal(second.doc.tasks[0].title, "Write final report");
  assert.equal(second.doc.tasks[0].priority, 2);
});

test("a line removed from the note never deletes its task", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: false }]);
  const second = sync(first.doc, []);
  assert.equal(second.doc.tasks.length, 1);
});

test("the same key in another note is a different task", () => {
  const first = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: false }]);
  const other = reconcileNoteTasks(first.doc, "Other.md", [{ key: "aaaa11", text: "Write report", checked: false }], TODAY, NOW);
  assert.equal(other.doc.tasks.length, 2);
});

test("retargetNoteSources follows a renamed note and a moved folder", () => {
  const doc = sync(EMPTY, [{ key: "aaaa11", text: "Write report", checked: false }]).doc;
  assert.equal(retargetNoteSources(doc, PATH, "Plan v2.md").tasks[0].source?.path, "Plan v2.md");
  assert.equal(retargetNoteSources(doc, "Projects", "Work/Projects").tasks[0].source?.path, "Work/Projects/Plan.md");
  assert.equal(retargetNoteSources(doc, "Other.md", "X.md"), doc);
});
