// Checks the pure rules the activity log page relies on. The page reads per-user data
// through the server-only store, so these tests use the pure helpers it calls after reading.
import test from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "@/features/activity-log/types";
import { addEntries, normalizeLog, summarize } from "@/features/activity-log/lib/entries";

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
