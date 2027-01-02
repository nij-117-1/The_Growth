// src/features/tools/tasks/lib/views.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task } from "../types";
import { createTask } from "./tasks";
import { boardColumns, monthWeeks, openCountsByDay, openTasksOn } from "./views";

const TODAY = "2027-01-06";

function task(title: string, dueDate: string | null, completed = false): Task {
  return { ...createTask({ title, dueDate, priority: 4, projectId: null }), completed };
}

test("board puts overdue and today together, then the next 7 days, later, and no date", () => {
  const columns = boardColumns(
    [
      task("late", "2027-01-02"),
      task("today", TODAY),
      task("in three", "2027-01-09"),
      task("in eight", "2027-01-14"),
      task("undated", null),
      task("done", TODAY, true),
    ],
    TODAY,
  );
  const titles = Object.fromEntries(columns.map((column) => [column.id, column.tasks.map((item) => item.title)]));
  assert.deepEqual(titles.today, ["late", "today"]);
  assert.deepEqual(titles.week, ["in three"]);
  assert.deepEqual(titles.later, ["in eight"]);
  assert.deepEqual(titles.nodate, ["undated"]);
});

test("board keeps all four columns even when empty, in a fixed order", () => {
  const columns = boardColumns([], TODAY);
  assert.deepEqual(
    columns.map((column) => column.id),
    ["today", "week", "later", "nodate"],
  );
  assert.ok(columns.every((column) => column.tasks.length === 0));
});

test("month grid starts on Monday and fills whole weeks", () => {
  // January 2027 starts on a Friday, so the first week begins Monday 2026-12-28.
  const weeks = monthWeeks(2027, 0);
  assert.equal(weeks[0][0], "2026-12-28");
  assert.equal(weeks[0][4], "2027-01-01");
  assert.ok(weeks.every((week) => week.length === 7));
  const last = weeks[weeks.length - 1];
  // 31 January 2027 is a Sunday, so the last week ends on it.
  assert.equal(last[last.length - 1], "2027-01-31");
});

test("month grid has no empty week when the month fits exactly", () => {
  // February 2027 starts on a Monday and has 28 days, so it is exactly four weeks.
  const weeks = monthWeeks(2027, 1);
  assert.equal(weeks.length, 4);
  assert.equal(weeks[0][0], "2027-02-01");
  assert.equal(weeks[3][6], "2027-02-28");
});

test("open tasks on a day and per-day counts skip completed and undated tasks", () => {
  const tasks = [task("a", TODAY), task("b", TODAY), task("c", TODAY, true), task("d", null), task("e", "2027-01-07")];
  assert.deepEqual(
    openTasksOn(tasks, TODAY).map((item) => item.title),
    ["a", "b"],
  );
  const counts = openCountsByDay(tasks);
  assert.equal(counts.get(TODAY), 2);
  assert.equal(counts.get("2027-01-07"), 1);
  assert.equal(counts.size, 2);
});
