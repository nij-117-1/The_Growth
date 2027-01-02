/**
 * Run from webui/ (needs the "@" alias):
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/dashboard-v2/lib/skill-page.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "@/features/activity-log/types";
import { toEntry } from "@/features/activity-log/lib/entries";
import { EMPTY_BOARD, normalizeBoard, withGoal, withItems } from "./skill-board-rules";
import { accuracy, dailyCounts, streak, subskillStats, suggestNext } from "./skill-stats";

const entry = (day: string, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  key: `${day}:${Math.random()}`,
  day,
  at: null,
  source: "practice",
  area: "knowledge",
  proof: "measured",
  label: "MCQ set",
  ...extra,
});

test("the log keeps a subskill id", () => {
  assert.equal(toEntry(entry("2027-01-02", { subskillId: "a" }))?.subskillId, "a");
});

test("accuracy is null with nothing scored, else a percent", () => {
  assert.equal(accuracy([entry("2027-01-02")]), null);
  assert.equal(accuracy([entry("2027-01-02", { correct: 3, total: 4 })]), 75);
});

test("a streak survives until the day ends and breaks on a gap", () => {
  const log = [entry("2026-12-31"), entry("2027-01-01")];
  assert.equal(streak(log, "2027-01-02"), 2);
  assert.equal(streak(log, "2027-01-03"), 0);
});

test("daily counts end today", () => {
  const days = dailyCounts([entry("2027-01-02")], "2027-01-02", 3);
  assert.deepEqual(days.map((d) => [d.day, d.count]), [["2026-12-31", 0], ["2027-01-01", 0], ["2027-01-02", 1]]);
});

test("the suggestion is the untouched subskill, then the weakest, then the oldest", () => {
  const subs = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
  const next = (log: ActivityEntry[]) => suggestNext(subskillStats(subs, log))?.subskill.id;
  assert.equal(next([entry("2027-01-02", { subskillId: "a" })]), "b");
  assert.equal(next([entry("2027-01-02", { subskillId: "a", correct: 4, total: 4 }), entry("2027-01-02", { subskillId: "b", correct: 1, total: 4 })]), "b");
  assert.equal(next([entry("2027-01-01", { subskillId: "a" }), entry("2027-01-02", { subskillId: "b" })]), "a");
  assert.equal(suggestNext([]), null);
});

test("a changed goal drops old progress; a damaged board reads as empty", () => {
  const board = { ...EMPTY_BOARD, goal: "x", progress: { percent: 50, note: "", on: "2027-01-02" } };
  assert.equal(withGoal(board, " x ").progress?.percent, 50);
  assert.equal(withGoal(board, "y").progress, null);
  assert.deepEqual(normalizeBoard("junk"), EMPTY_BOARD);
  assert.deepEqual(withItems(EMPTY_BOARD, ["app:/tasks"], true).items, ["app:/tasks"]);
});
