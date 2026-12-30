// Checks the pure rules the activity log page relies on. The page reads per-user data
// through the server-only store, so these tests use the pure helpers it calls after reading.
import test from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "@/features/activity-log/types";
import { addEntries, groupByDay, newestFirst, normalizeLog, previousWeek, summarize } from "@/features/activity-log/lib/entries";

const TODAY = "2026-03-10";

const entry = (key: string, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  key,
  day: TODAY,
  at: null,
  source: "tasks",
  area: "discipline",
  proof: "self",
  label: "Task",
  ...extra,
});

test("happy path: entries recorded for two skills both appear in the log", () => {
  const python = entry("tasks:1:2026-03-10", { masterSubjectId: "python" });
  const spanish = entry("tasks:2:2026-03-10", { masterSubjectId: "spanish" });
  const log = addEntries([], [python, spanish]);
  assert.equal(log.length, 2);
  assert.deepEqual(log.map((item) => item.masterSubjectId).sort(), ["python", "spanish"]);
});

test("the same completion recorded again counts once", () => {
  const python = entry("tasks:1:2026-03-10", { masterSubjectId: "python" });
  const log = addEntries(addEntries([], [python]), [python]);
  assert.equal(log.length, 1);
  assert.equal(summarize(log, TODAY).today, 1);
});

test("empty state: a new user has zero counts for every period", () => {
  const counts = summarize([], TODAY);
  assert.equal(counts.today, 0);
  assert.equal(counts.week, 0);
  assert.equal(counts.month, 0);
  assert.ok(counts.areas.every((area) => area.count === 0));
});

test("error path: a damaged stored list gives no entries, and bad items are dropped", () => {
  assert.deepEqual(normalizeLog("not a list"), []);
  const good = entry("tasks:3:2026-03-10");
  const cleaned = normalizeLog([good, null, { key: "", day: "nope" }, { ...good, source: "unknown-source" }]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0]?.key, "tasks:3:2026-03-10");
});

test("the week before counts the 7 days before the last 7, with both edges", () => {
  const log = [
    entry("today", { day: TODAY }), // 2026-03-10, in this week
    entry("edge-this", { day: "2026-03-04" }), // first day of the last 7 days
    entry("edge-before", { day: "2026-03-03" }), // last day of the week before
    entry("older", { day: "2026-02-20" }), // too old for either week
  ];
  assert.equal(previousWeek(log, TODAY), 1);
  assert.equal(summarize(log, TODAY).week, 2);
  assert.equal(previousWeek([], TODAY), 0);
});

test("newest first sorts by day, then time, whatever order was stored", () => {
  const log = [
    entry("old", { day: "2026-03-01" }),
    entry("early", { day: TODAY, at: "2026-03-10T08:00:00.000Z" }),
    entry("late", { day: TODAY, at: "2026-03-10T18:00:00.000Z" }),
  ];
  assert.deepEqual(newestFirst(log).map((item) => item.key), ["late", "early", "old"]);
});

test("grouping by day keeps the newest-first order and counts each day", () => {
  const sorted = newestFirst([entry("a"), entry("b", { day: "2026-03-09" }), entry("c"), entry("d", { day: "2026-03-08" })]);
  const groups = groupByDay(sorted);
  assert.deepEqual(groups.map((group) => group.day), [TODAY, "2026-03-09", "2026-03-08"]);
  assert.deepEqual(groups.map((group) => group.entries.length), [2, 1, 1]);
  assert.deepEqual(groupByDay([]), []);
});
