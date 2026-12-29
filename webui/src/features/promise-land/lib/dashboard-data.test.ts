// src/features/promise-land/lib/dashboard-data.test.ts
/** Tests for the dashboard reads: each user sees only their own promises and open tasks. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { createTask } from "@/features/tools/tasks/lib/tasks";
import { createPromise, PROMISE_NAMESPACE } from "@/features/promise-land/lib/promises";
import { loadDashboardPromises, loadDashboardTasks } from "./dashboard-data";

const NOW = new Date(2026, 11, 28, 9, 0);
const ADA = "ada.example.user";
const BEN = "ben.example.user";
const NEW = "new.example.user";

test("empty state: a user with nothing saved sees no promises and no tasks", async () => {
  assert.deepEqual(await loadDashboardPromises(NEW), { open: [], doneCount: 0 });
  assert.deepEqual(await loadDashboardTasks(NEW, 5), { items: [], openCount: 0 });
});

test("tasks: completed tasks are left out, open ones are counted and limited", async () => {
  const open = (title: string, dueDate: string | null) => createTask({ title, dueDate, priority: 4, now: NOW });
  const done = { ...open("Old job", "2026-12-01"), completed: true, completedAt: NOW.toISOString() };
  await writeUserData(ADA, "tasks", {
    tasks: [open("Later", "2027-01-05"), open("Soon", "2026-12-29"), open("No date", null), done],
  });
  const result = await loadDashboardTasks(ADA, 2);
  assert.equal(result.openCount, 3);
  assert.deepEqual(result.items.map((task) => task.title), ["Soon", "Later"]);
});

test("owner scoping: one user's tasks never appear for another user", async () => {
  await writeUserData(ADA, "tasks", { tasks: [createTask({ title: "Ada's private task", dueDate: null, priority: 1, now: NOW })] });
  await writeUserData(BEN, "tasks", { tasks: [createTask({ title: "Ben's task", dueDate: null, priority: 2, now: NOW })] });
  const ben = await loadDashboardTasks(BEN, 10);
  assert.deepEqual(ben.items.map((task) => task.title), ["Ben's task"]);
  assert.equal(ben.openCount, 1);
});

test("promises: open ones are listed and finished ones only counted", async () => {
  const first = createPromise({ text: "Call my sister", kind: "promise", dueDate: null, now: NOW });
  const second = { ...createPromise({ text: "Run a 5k", kind: "goal", dueDate: null, now: NOW }), completed: true };
  await writeUserData(ADA, PROMISE_NAMESPACE, { items: [first, second] });
  const result = await loadDashboardPromises(ADA);
  assert.deepEqual(result.open.map((item) => item.text), ["Call my sister"]);
  assert.equal(result.doneCount, 1);
});

test("owner scoping: promises are not shared between users", async () => {
  await writeUserData(BEN, PROMISE_NAMESPACE, {
    items: [createPromise({ text: "Ben's promise", kind: "promise", dueDate: null, now: NOW })],
  });
  const ada = await loadDashboardPromises(ADA);
  assert.ok(!ada.open.some((item) => item.text === "Ben's promise"));
  assert.equal(ada.open.length, 1); // only Ada's own open promise from the test above
  const ben = await loadDashboardPromises(BEN);
  assert.deepEqual(ben.open.map((item) => item.text), ["Ben's promise"]);
});
