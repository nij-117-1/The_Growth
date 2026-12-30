import { test } from "node:test";
import assert from "node:assert/strict";
import type { DailyTask } from "../types";
import { doneCount, lastSevenDays, weekdayName } from "./week";

const base: DailyTask = {
  id: "t",
  kind: "next",
  title: "Stance",
  why: "",
  steps: ["Hold it."],
  selfCheck: "",
  minutes: 10,
  date: "2026-12-30",
  pain: "none",
  status: "open",
};

test("weekday names match the calendar", () => {
  assert.equal(weekdayName("1970-01-01"), "Thu");
  assert.equal(weekdayName("2026-12-30"), "Wed");
  assert.equal(weekdayName("2026-12-27"), "Sun");
});

test("the strip is seven days ending today, oldest first", () => {
  const days = lastSevenDays([], "2026-12-30");
  assert.equal(days.length, 7);
  assert.equal(days[0]!.date, "2026-12-24");
  assert.equal(days[6]!.date, "2026-12-30");
  assert.ok(days.every((d) => d.status === "none"));
});

test("a done task beats an open one, and an open one beats a skip, on the same day", () => {
  const history: DailyTask[] = [
    { ...base, id: "a", status: "skipped" },
    { ...base, id: "b", status: "open" },
    { ...base, id: "c", status: "done", feel: "right" },
    { ...base, id: "d", date: "2026-12-29", status: "skipped" },
    { ...base, id: "e", date: "2026-12-29", status: "open" },
  ];
  const days = lastSevenDays(history, "2026-12-30");
  assert.equal(days[6]!.status, "done");
  assert.equal(days[5]!.status, "open");
  assert.equal(doneCount(days), 1);
});

test("tasks older than the seven days are ignored, and invalid dates are skipped", () => {
  const history: DailyTask[] = [
    { ...base, id: "old", date: "2026-12-01", status: "done" },
    { ...base, id: "bad", date: "not-a-day", status: "done" },
  ];
  const days = lastSevenDays(history, "2026-12-30");
  assert.equal(doneCount(days), 0);
});

test("an invalid today gives an empty strip", () => {
  assert.deepEqual(lastSevenDays([], "30/12/2026"), []);
});
