import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeProgress } from "./progress";
import type { PromiseItem } from "../types";

const TODAY = "2026-12-30";

const item = (over: Partial<PromiseItem> = {}): PromiseItem => ({
  id: "a",
  text: "Walk the dog",
  description: "",
  kind: "goal",
  dueDate: null,
  completed: false,
  completedAt: null,
  createdAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-01T09:00:00.000Z",
  ...over,
});

test("summarizeProgress: an empty list gives zeros", () => {
  assert.deepEqual(summarizeProgress([], TODAY), {
    open: 0,
    overdue: 0,
    dueToday: 0,
    dueOrOverdue: 0,
    doneThisWeek: 0,
  });
});

test("summarizeProgress: counts open, overdue and due today separately, with their sum", () => {
  const items = [
    item({ id: "1", dueDate: "2026-12-27" }),
    item({ id: "2", dueDate: "2026-12-30" }),
    item({ id: "3", dueDate: "2027-01-06" }),
    item({ id: "4" }),
  ];
  const progress = summarizeProgress(items, TODAY);
  assert.equal(progress.open, 4);
  assert.equal(progress.overdue, 1);
  assert.equal(progress.dueToday, 1);
  assert.equal(progress.dueOrOverdue, 2);
});

test("summarizeProgress: completed items are never overdue or due, and do not count as open", () => {
  const items = [item({ id: "1", dueDate: "2026-12-01", completed: true, completedAt: "2026-12-29T10:00:00.000Z" })];
  const progress = summarizeProgress(items, TODAY);
  assert.equal(progress.open, 0);
  assert.equal(progress.overdue, 0);
  assert.equal(progress.dueOrOverdue, 0);
  assert.equal(progress.doneThisWeek, 1);
});

test("summarizeProgress: done this week covers the last seven days including today", () => {
  const items = [
    item({ id: "today", completed: true, completedAt: "2026-12-30T08:00:00.000Z" }),
    item({ id: "six-days", completed: true, completedAt: "2026-12-24T08:00:00.000Z" }),
    item({ id: "seven-days", completed: true, completedAt: "2026-12-23T08:00:00.000Z" }),
  ];
  assert.equal(summarizeProgress(items, TODAY).doneThisWeek, 2);
});
