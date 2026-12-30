/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/tools/tasks/lib/list-view.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { finishedToday, groupTasks, openDueOn, splitPastedList } from "./list-view";
import { createTask, filterTasks, normalizeTasks, toggleTaskCompletion } from "./tasks";

const NOW = new Date(2026, 11, 24, 12);
const TODAY = "2026-12-24";
const make = (title: string, dueDate: string | null) => createTask({ title, dueDate, priority: 4, now: NOW });

test("Today splits into overdue and today, and drops an empty section", () => {
  const groups = groupTasks([make("late", "2026-12-20"), make("now", TODAY)], "today", TODAY);
  assert.deepEqual(groups.map((group) => group.label), ["Overdue", "Today"]);
  assert.deepEqual(groupTasks([make("now", TODAY)], "today", TODAY).map((group) => group.key), ["today"]);
});

test("Upcoming has one section per day, and Inbox is not split", () => {
  const tasks = [make("a", "2026-12-25"), make("b", "2026-12-25"), make("c", "2027-01-02")];
  const groups = groupTasks(filterTasks(tasks, { view: "upcoming", projectId: null, labelId: null }, TODAY), "upcoming", TODAY);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].label, "Tomorrow");
  assert.equal(groups[0].tasks.length, 2);
  assert.equal(groupTasks(tasks, "inbox", TODAY)[0].label, null);
});

test("finishedToday counts one-off and repeating completions, and survives a reload", () => {
  const once = toggleTaskCompletion(make("once", TODAY), TODAY, NOW);
  const repeat = toggleTaskCompletion({ ...make("daily", TODAY), recurrence: "daily" }, TODAY, NOW);
  assert.equal(repeat.completed, false);
  assert.equal(finishedToday(normalizeTasks([once, repeat, make("open", TODAY)]), TODAY), 2);
  assert.equal(finishedToday([once, repeat], "2026-12-25"), 0);
});

test("openDueOn counts open tasks on one day, not completed or other days", () => {
  const done = { ...make("done", "2026-12-25"), completed: true };
  const tasks = [make("a", "2026-12-25"), make("b", "2026-12-25"), make("c", "2026-12-26"), make("d", null), done];
  assert.equal(openDueOn(tasks, "2026-12-25"), 2);
  assert.equal(openDueOn(tasks, "2026-12-27"), 0);
});

test("splitPastedList strips list markers and skips ticked lines", () => {
  const text = "- Buy milk\n2. Call Ravi\n\n- [ ] Pay rent\n- [x] Already done\n  plain line  ";
  assert.deepEqual(splitPastedList(text), ["Buy milk", "Call Ravi", "Pay rent", "plain line"]);
});
