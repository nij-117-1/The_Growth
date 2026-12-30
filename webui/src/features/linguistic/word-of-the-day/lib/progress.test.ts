import assert from "node:assert/strict";
import { test } from "node:test";
import { weekProgress } from "./progress";

test("returns seven days ending on today, oldest first", () => {
  const view = weekProgress([], "2026-03-04");
  assert.ok(view);
  assert.deepEqual(
    view.days.map((day) => day.date),
    ["2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02", "2026-03-03", "2026-03-04"],
  );
  assert.equal(view.days[6].isToday, true);
  assert.equal(view.days.filter((day) => day.isToday).length, 1);
});

test("marks the days that have a word and counts them", () => {
  const words = [{ date: "2026-03-04" }, { date: "2026-03-02" }, { date: "2026-03-02" }, { date: "2026-02-01" }];
  const view = weekProgress(words, "2026-03-04");
  assert.ok(view);
  assert.equal(view.daysLearned, 2, "two distinct days in the week, even with two words on one day");
  assert.equal(view.totalWords, 4, "the total counts every word, including older ones");
  assert.deepEqual(
    view.days.filter((day) => day.learned).map((day) => day.dayOfMonth),
    [2, 4],
  );
});

test("ignores words without a date", () => {
  const view = weekProgress([{}, { date: undefined }], "2026-03-04");
  assert.ok(view);
  assert.equal(view.daysLearned, 0);
  assert.equal(view.totalWords, 2);
});

test("handles the month and year boundary", () => {
  const view = weekProgress([{ date: "2026-01-01" }], "2026-01-03");
  assert.ok(view);
  assert.equal(view.days[0].date, "2025-12-28");
  assert.equal(view.days.find((day) => day.date === "2026-01-01")?.learned, true);
});

test("returns null when today is not a calendar day", () => {
  assert.equal(weekProgress([], ""), null);
  assert.equal(weekProgress([], "2026-3-4"), null);
  assert.equal(weekProgress([], "not a date"), null);
});
