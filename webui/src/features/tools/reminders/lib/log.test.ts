// src/features/tools/reminders/lib/log.test.ts
/** Tests for the answer log: reading stored entries, recording an answer, and counting today. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { answerKey, countAnswersToday, LOG_KEEP_DAYS, LOG_MAX, normalizeLog, recordAnswer, type ReminderLogEntry } from "./log";
import { nextFireToday } from "./schedule";
import type { Reminder } from "../types";

const DAY = 24 * 60 * 60_000;
// Local times, so the "same day" checks hold in any time zone.
const NOON = new Date(2026, 11, 30, 12, 0);
const at = (hour: number, minute = 0, dayOffset = 0) => new Date(2026, 11, 30 + dayOffset, hour, minute).toISOString();

function entry(reminderId: string, dueAt: string, answer: "done" | "skipped" = "done"): ReminderLogEntry {
  return { reminderId, name: "Drink water", dueAt, answer, answeredAt: dueAt };
}

test("normalizeLog keeps valid entries and drops malformed ones", () => {
  const raw = [
    entry("a", at(9)),
    { reminderId: "", name: "x", dueAt: at(9), answer: "done", answeredAt: at(9) },
    { reminderId: "b", name: "x", dueAt: "not a date", answer: "done", answeredAt: at(9) },
    { reminderId: "c", name: "x", dueAt: at(9), answer: "snoozed", answeredAt: at(9) },
    null,
    "text",
  ];
  const result = normalizeLog(raw);
  assert.equal(result.length, 1);
  assert.equal(result[0].reminderId, "a");
  assert.deepEqual(normalizeLog(undefined), []);
});

test("normalizeLog trims and caps names", () => {
  const [item] = normalizeLog([{ ...entry("a", at(9)), name: `  ${"x".repeat(120)}  ` }]);
  assert.equal(item.name.length, 80);
});

test("recordAnswer replaces an earlier answer for the same fire time", () => {
  const first = entry("a", at(9), "skipped");
  const second = entry("a", at(9), "done");
  const result = recordAnswer([first], second, NOON);
  assert.equal(result.length, 1);
  assert.equal(result[0].answer, "done");
  assert.equal(answerKey("a", at(9)), answerKey(first.reminderId, first.dueAt));
});

test("recordAnswer drops entries older than the keep window and sorts oldest first", () => {
  const old = entry("a", new Date(NOON.getTime() - (LOG_KEEP_DAYS + 1) * DAY).toISOString());
  const earlier = entry("a", at(8));
  const later = entry("b", at(10));
  const result = recordAnswer([old, later], earlier, NOON);
  assert.deepEqual(
    result.map((item) => item.dueAt),
    [earlier.dueAt, later.dueAt],
  );
});

test("recordAnswer keeps only the newest LOG_MAX entries", () => {
  const many = Array.from({ length: LOG_MAX }, (_, index) => entry(`r${index}`, new Date(NOON.getTime() - (index + 1) * 60_000).toISOString()));
  const result = recordAnswer(many, entry("new", at(11)), NOON);
  assert.equal(result.length, LOG_MAX);
  assert.ok(result.some((item) => item.reminderId === "new"));
});

test("countAnswersToday counts done and skipped for today only", () => {
  const list = [entry("a", at(9)), entry("a", at(10), "skipped"), entry("b", at(9), "done"), entry("a", at(9, 0, -1))];
  assert.deepEqual(countAnswersToday(list, NOON), { done: 2, skipped: 1 });
  assert.deepEqual(countAnswersToday(list, NOON, "a"), { done: 1, skipped: 1 });
  assert.deepEqual(countAnswersToday([], NOON), { done: 0, skipped: 0 });
});

const base: Reminder = {
  id: "r",
  name: "Water",
  every: 2,
  unit: "hours",
  windowStart: "09:00",
  windowEnd: "21:00",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  enabled: true,
  createdAt: new Date(2026, 11, 1, 8, 0).toISOString(),
};

test("nextFireToday gives the earliest next time today, and nothing once today is over", () => {
  // Every 2 hours from 09:00 at noon: 13:00 is next. A second reminder at 12:30 would come first.
  assert.equal(nextFireToday([base], NOON)?.at.getHours(), 13);
  const earlier = { ...base, id: "s", name: "Stand", every: 30, unit: "minutes" as const, windowStart: "00:00", windowEnd: "00:00" };
  const next = nextFireToday([base, earlier], NOON);
  assert.equal(next?.name, "Stand");
  assert.equal(next?.at.getHours(), 12);
  assert.equal(next?.at.getMinutes(), 30);
  assert.equal(nextFireToday([{ ...base, enabled: false }], NOON), null);
  // After the window ends for the day, nothing else is due today.
  assert.equal(nextFireToday([base], new Date(2026, 11, 30, 21, 30)), null);
});
