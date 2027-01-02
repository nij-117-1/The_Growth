import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyPromiseEdit,
  completedLabel,
  countDoneSince,
  createPromise,
  daysBefore,
  drawRandomOpen,
  drawWeight,
  normalizePromises,
  sortPromises,
  summarizeDue,
  toggleComplete,
} from "@/features/promise-land/lib/promises";
import type { PromiseItem } from "@/features/promise-land/types";

const TODAY = "2026-12-29";
const NOW = new Date("2026-12-29T10:00:00.000Z");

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

test("createPromise: trims text, keeps kind and date, starts open", () => {
  const created = createPromise({ text: "  Call Sam  ", kind: "promise", dueDate: "2027-01-02", now: NOW });
  assert.equal(created.text, "Call Sam");
  assert.equal(created.kind, "promise");
  assert.equal(created.dueDate, "2027-01-02");
  assert.equal(created.completed, false);
  assert.equal(created.completedAt, null);
  assert.equal(created.createdAt, NOW.toISOString());
  assert.equal(created.updatedAt, NOW.toISOString());
  assert.ok(created.id.length > 0);
});

test("createPromise: text is capped at 300 characters", () => {
  const created = createPromise({ text: "x".repeat(500), kind: "goal", dueDate: null, now: NOW });
  assert.equal(created.text.length, 300);
});

test("createPromise: each new item gets its own id", () => {
  const first = createPromise({ text: "A", kind: "goal", dueDate: null, now: NOW });
  const second = createPromise({ text: "A", kind: "goal", dueDate: null, now: NOW });
  assert.notEqual(first.id, second.id);
});

test("normalizePromises: a non-array value gives an empty list", () => {
  for (const value of [undefined, null, "items", 42, { id: "x" }]) {
    assert.deepEqual(normalizePromises(value), []);
  }
});

test("normalizePromises: drops entries that cannot be used", () => {
  const bad: unknown[] = [
    null,
    "text",
    { text: "no id" },
    { id: 7, text: "numeric id" },
    { id: "b" },
    { id: "c", text: "   " },
  ];
  assert.deepEqual(normalizePromises(bad), []);
});

test("normalizePromises: repairs fields of a usable entry", () => {
  const [repaired] = normalizePromises([
    { id: "d", text: "  Read  ", kind: "weird", dueDate: "2026-2-3", completed: "yes", completedAt: 5 },
  ]);
  assert.equal(repaired.text, "Read");
  assert.equal(repaired.kind, "goal");
  assert.equal(repaired.dueDate, null);
  assert.equal(repaired.completed, false);
  assert.equal(repaired.completedAt, null);
});

test("normalizePromises: keeps a valid kind and date, and a real completion", () => {
  const [kept] = normalizePromises([
    {
      id: "e",
      text: "Pay rent",
      kind: "promise",
      dueDate: "2026-12-31",
      completed: true,
      completedAt: "2026-12-28T08:00:00.000Z",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-28T08:00:00.000Z",
    },
  ]);
  assert.equal(kept.kind, "promise");
  assert.equal(kept.dueDate, "2026-12-31");
  assert.equal(kept.completed, true);
  assert.equal(kept.completedAt, "2026-12-28T08:00:00.000Z");
});

test("normalizePromises: missing timestamps fall back to the epoch and creation time", () => {
  const [missing] = normalizePromises([{ id: "f", text: "Old entry" }]);
  assert.equal(missing.createdAt, new Date(0).toISOString());
  assert.equal(missing.updatedAt, missing.createdAt);
});

test("normalizePromises: text is capped at 300 characters", () => {
  const [long] = normalizePromises([{ id: "g", text: "y".repeat(400) }]);
  assert.equal(long.text.length, 300);
});

test("sortPromises: open first, then by due date with no date last, then by creation", () => {
  const items = [
    item({ id: "done", completed: true, dueDate: "2026-12-01", createdAt: "2026-12-01T00:00:00.000Z" }),
    item({ id: "nodate-new", dueDate: null, createdAt: "2026-12-10T00:00:00.000Z" }),
    item({ id: "later", dueDate: "2027-01-05" }),
    item({ id: "soon", dueDate: "2026-12-30" }),
    item({ id: "nodate-old", dueDate: null, createdAt: "2026-12-02T00:00:00.000Z" }),
  ];
  assert.deepEqual(
    sortPromises(items).map((entry) => entry.id),
    ["soon", "later", "nodate-old", "nodate-new", "done"],
  );
});

test("sortPromises: does not change the order of the input array", () => {
  const items = [item({ id: "b", dueDate: "2027-01-01" }), item({ id: "a", dueDate: "2026-01-01" })];
  sortPromises(items);
  assert.deepEqual(items.map((entry) => entry.id), ["b", "a"]);
});

test("applyPromiseEdit: changes the editable fields and keeps completion and creation time", () => {
  const original = item({ completed: true, completedAt: "2026-12-20T00:00:00.000Z" });
  const edited = applyPromiseEdit(
    original,
    { text: "  New words  ", kind: "promise", dueDate: "2027-02-01" },
    NOW,
  );
  assert.equal(edited.id, original.id);
  assert.equal(edited.text, "New words");
  assert.equal(edited.kind, "promise");
  assert.equal(edited.dueDate, "2027-02-01");
  assert.equal(edited.completed, true);
  assert.equal(edited.completedAt, "2026-12-20T00:00:00.000Z");
  assert.equal(edited.createdAt, original.createdAt);
  assert.equal(edited.updatedAt, NOW.toISOString());
});

test("applyPromiseEdit: an edit can clear the due date", () => {
  const edited = applyPromiseEdit(item({ dueDate: "2026-12-30" }), { text: "A", kind: "goal", dueDate: null }, NOW);
  assert.equal(edited.dueDate, null);
});

test("summarizeDue: overdue earliest first, then due today; open and dated only", () => {
  const items = [
    item({ id: "over-late", dueDate: "2026-12-28" }),
    item({ id: "over-early", dueDate: "2026-12-20" }),
    item({ id: "today", dueDate: TODAY }),
    item({ id: "future", dueDate: "2027-01-01" }),
    item({ id: "nodate", dueDate: null }),
    item({ id: "done-overdue", dueDate: "2026-12-01", completed: true }),
    item({ id: "done-today", dueDate: TODAY, completed: true }),
  ];
  const summary = summarizeDue(items, TODAY);
  assert.deepEqual(summary.overdue.map((entry) => entry.id), ["over-early", "over-late"]);
  assert.deepEqual(summary.dueToday.map((entry) => entry.id), ["today"]);
});

test("summarizeDue: empty list gives no overdue and nothing due today", () => {
  assert.deepEqual(summarizeDue([], TODAY), { overdue: [], dueToday: [] });
});

test("toggleComplete: open becomes done with a timestamp, and back again", () => {
  const done = toggleComplete(item(), NOW);
  assert.equal(done.completed, true);
  assert.equal(done.completedAt, NOW.toISOString());
  const reopened = toggleComplete(done, new Date("2026-12-30T00:00:00.000Z"));
  assert.equal(reopened.completed, false);
  assert.equal(reopened.completedAt, null);
  assert.equal(reopened.updatedAt, "2026-12-30T00:00:00.000Z");
});

test("drawWeight: overdue weighs most, then due today, then everything else", () => {
  const cases: Array<[string, PromiseItem, number]> = [
    ["no date", item({ dueDate: null }), 1],
    ["overdue", item({ dueDate: "2026-12-01" }), 3],
    ["due today", item({ dueDate: TODAY }), 2],
    ["future", item({ dueDate: "2027-01-01" }), 1],
  ];
  for (const [label, entry, weight] of cases) {
    assert.equal(drawWeight(entry, TODAY), weight, label);
  }
});

test("drawRandomOpen: null when nothing is open", () => {
  assert.equal(drawRandomOpen([], TODAY), null);
  assert.equal(drawRandomOpen([item({ completed: true })], TODAY), null);
});

test("drawRandomOpen: only open items can be drawn", () => {
  const items = [item({ id: "done", completed: true }), item({ id: "open" })];
  for (const random of [0, 0.5, 0.999]) {
    assert.equal(drawRandomOpen(items, TODAY, { random: () => random })?.id, "open");
  }
});

test("drawRandomOpen: weighted by urgency using an injected random source", () => {
  // Weights: no date = 1, overdue = 3. Total 4. The first item covers random in [0, 0.25).
  const items = [item({ id: "plain" }), item({ id: "overdue", dueDate: "2026-12-01" })];
  assert.equal(drawRandomOpen(items, TODAY, { random: () => 0 })?.id, "plain");
  assert.equal(drawRandomOpen(items, TODAY, { random: () => 0.249 })?.id, "plain");
  assert.equal(drawRandomOpen(items, TODAY, { random: () => 0.3 })?.id, "overdue");
  assert.equal(drawRandomOpen(items, TODAY, { random: () => 0.999 })?.id, "overdue");
});

test("drawRandomOpen: skip leaves out the excluded item when others are open", () => {
  const items = [item({ id: "a" }), item({ id: "b" })];
  for (const random of [0, 0.4, 0.9]) {
    assert.equal(drawRandomOpen(items, TODAY, { random: () => random, exclude: "a" })?.id, "b");
  }
});

test("drawRandomOpen: skip is ignored when the excluded item is the only open one", () => {
  const items = [item({ id: "only" })];
  assert.equal(drawRandomOpen(items, TODAY, { random: () => 0, exclude: "only" })?.id, "only");
});

test("completedLabel: a readable UTC day, or null when not completed", () => {
  assert.equal(completedLabel(item({ completedAt: "2026-12-12T23:30:00.000Z" })), "12 Dec 2026");
  assert.equal(completedLabel(item({ completedAt: "2026-01-05T00:00:00.000Z" })), "5 Jan 2026");
  assert.equal(completedLabel(item({ completedAt: null })), null);
  assert.equal(completedLabel(item({ completedAt: "not-a-date-value" })), null);
});

test("countDoneSince: counts completions on or after the day, ignoring open items", () => {
  const items = [
    item({ id: "old", completed: true, completedAt: "2026-12-10T00:00:00.000Z" }),
    item({ id: "edge", completed: true, completedAt: "2026-12-22T09:00:00.000Z" }),
    item({ id: "recent", completed: true, completedAt: "2026-12-29T09:00:00.000Z" }),
    item({ id: "open", completed: false, completedAt: "2026-12-29T09:00:00.000Z" }),
  ];
  assert.equal(countDoneSince(items, "2026-12-22"), 2);
  assert.equal(countDoneSince(items, "2026-12-30"), 0);
  assert.equal(countDoneSince([], "2026-12-22"), 0);
});

test("daysBefore: calendar arithmetic across month, year and leap-day boundaries", () => {
  const cases: Array<[string, number, string]> = [
    ["2026-12-29", 0, "2026-12-29"],
    ["2026-12-29", 30, "2026-11-29"],
    ["2026-01-01", 1, "2025-12-31"],
    ["2026-03-01", 1, "2026-02-28"],
    ["2028-03-01", 1, "2028-02-29"],
  ];
  for (const [day, days, expected] of cases) {
    assert.equal(daysBefore(day, days), expected, `${day} minus ${days}`);
  }
});

test("description: trimmed and capped on create and edit, empty when missing", () => {
  const long = "d".repeat(1200);
  const created = createPromise({ text: "Call Sam", description: `  ${long}  `, kind: "promise", dueDate: null, now: NOW });
  assert.equal(created.description.length, 1000);
  assert.equal(createPromise({ text: "Call Sam", kind: "promise", dueDate: null, now: NOW }).description, "");
  const edited = applyPromiseEdit(item(), { text: "Walk the dog", description: " Before work ", kind: "goal", dueDate: null }, NOW);
  assert.equal(edited.description, "Before work");
});

test("description: stored items from before the field existed read as empty", () => {
  const [old] = normalizePromises([{ id: "x", text: "Old one", kind: "goal", dueDate: null, completed: false, createdAt: "2026-12-01T09:00:00.000Z" }]);
  assert.equal(old.description, "");
  const [bad] = normalizePromises([{ id: "y", text: "Odd", description: 42 }]);
  assert.equal(bad.description, "");
});
