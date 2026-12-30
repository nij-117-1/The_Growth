/** Tests for the focus summary: the week totals and the start-again list. Clock values are local, so the tests hold in any time zone. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { FocusSession } from "./focus";
import { recentTasks, weekSummary } from "./summary";

const asOf = new Date(2026, 2, 10, 12).getTime();
const at = (year: number, month: number, day: number, hour: number) => new Date(year, month, day, hour).toISOString();
const session = (id: string, when: string, task: string, minutes: number, went: FocusSession["went"] = "okay"): FocusSession => ({
  id,
  at: when,
  task,
  minutes,
  distractions: 0,
  went,
});

test("happy path: sessions on different days land on the right day, today last", () => {
  const week = weekSummary([session("a1", at(2026, 2, 10, 9), "Read", 25, "good"), session("a2", at(2026, 2, 8, 14), "Maths", 15)], asOf);
  assert.equal(week.days.length, 7);
  assert.equal(week.days[6].minutes, 25);
  assert.equal(week.days[4].minutes, 15);
  assert.equal(week.sessions, 2);
  assert.equal(week.minutes, 40);
  assert.equal(week.wentWell, 1);
});

test("empty state: no sessions gives seven empty days", () => {
  const week = weekSummary([], asOf);
  assert.equal(week.days.length, 7);
  assert.equal(week.sessions, 0);
  assert.equal(week.minutes, 0);
  assert.ok(week.days.every((day) => day.minutes === 0 && day.sessions === 0));
});

test("sessions older than seven days are left out of the week", () => {
  const week = weekSummary([session("old1", at(2026, 2, 2, 9), "Old", 45)], asOf);
  assert.equal(week.sessions, 0);
  assert.equal(week.minutes, 0);
});

test("error path: a session with a broken date is skipped, not counted", () => {
  const week = weekSummary([session("bad1", "not a date", "Read", 25)], asOf);
  assert.equal(week.sessions, 0);
});

test("the week starts six days before today, with weekday labels", () => {
  const week = weekSummary([], asOf);
  assert.equal(week.days[0].key, "2026-3-4");
  assert.equal(week.days[6].key, "2026-3-10");
  assert.ok(week.days[6].weekday.length > 0);
});

test("recent tasks: newest first, no repeats, trimmed, capped at the limit", () => {
  const list = [
    session("t1", at(2026, 2, 10, 9), "  Read chapter 3 ", 25),
    session("t2", at(2026, 2, 10, 8), "Maths", 15),
    session("t3", at(2026, 2, 9, 8), "Read chapter 3", 25),
    session("t4", at(2026, 2, 9, 7), "Essay plan", 10),
    session("t5", at(2026, 2, 8, 7), "Old task", 10),
  ];
  assert.deepEqual(recentTasks(list), ["Read chapter 3", "Maths", "Essay plan"]);
  assert.deepEqual(recentTasks([]), []);
});
