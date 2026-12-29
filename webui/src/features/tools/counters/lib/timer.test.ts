import { test } from "node:test";
import assert from "node:assert/strict";
import type { TimerState } from "../types";
import { durationFromParts, formatClock, idleTimer, MAX_DURATION_SEC, pauseTimer, remainingMs, startTimer, syncTimer } from "./timer";

const T0 = 1_000_000;

test("an idle timer holds the full duration and has no end time", () => {
  assert.deepEqual(idleTimer(5000), { status: "idle", remainingMs: 5000, endsAt: null });
});

test("starting an idle timer sets the end time from now", () => {
  assert.deepEqual(startTimer(idleTimer(5000), T0), { status: "running", remainingMs: 5000, endsAt: T0 + 5000 });
});

test("starting a timer that is already running changes nothing", () => {
  const running: TimerState = { status: "running", remainingMs: 5000, endsAt: T0 + 5000 };
  assert.equal(startTimer(running, T0 + 1000), running);
});

test("a timer with no time left does not start", () => {
  const empty: TimerState = { status: "done", remainingMs: 0, endsAt: T0 };
  assert.equal(startTimer(empty, T0 + 1), empty);
});

test("resuming a paused timer uses the time it still has", () => {
  const paused: TimerState = { status: "paused", remainingMs: 2000, endsAt: null };
  assert.deepEqual(startTimer(paused, T0), { status: "running", remainingMs: 2000, endsAt: T0 + 2000 });
});

test("pausing a running timer keeps the time left", () => {
  const running: TimerState = { status: "running", remainingMs: 5000, endsAt: T0 + 5000 };
  assert.deepEqual(pauseTimer(running, T0 + 3000), { status: "paused", remainingMs: 2000, endsAt: null });
});

test("pausing after the end time leaves zero, not a negative number", () => {
  const running: TimerState = { status: "running", remainingMs: 5000, endsAt: T0 + 5000 };
  assert.deepEqual(pauseTimer(running, T0 + 9000), { status: "paused", remainingMs: 0, endsAt: null });
});

test("pausing a timer that is not running changes nothing", () => {
  const idle = idleTimer(5000);
  assert.equal(pauseTimer(idle, T0), idle);
});

test("syncTimer marks a running timer done once its end time has passed", () => {
  const running: TimerState = { status: "running", remainingMs: 5000, endsAt: T0 + 5000 };
  assert.equal(syncTimer(running, T0 + 4999), running);
  assert.deepEqual(syncTimer(running, T0 + 5000), { status: "done", remainingMs: 0, endsAt: T0 + 5000 });
});

test("syncTimer leaves paused, idle and done timers alone", () => {
  for (const state of [idleTimer(5000), { status: "paused", remainingMs: 10, endsAt: null } as TimerState]) {
    assert.equal(syncTimer(state, T0 + 999_999), state);
  }
});

test("remainingMs counts down while running and is fixed otherwise", () => {
  const running: TimerState = { status: "running", remainingMs: 5000, endsAt: T0 + 5000 };
  assert.equal(remainingMs(running, T0 + 1000), 4000);
  assert.equal(remainingMs(running, T0 + 9000), 0);
  assert.equal(remainingMs({ status: "paused", remainingMs: 700, endsAt: null }, T0 + 9000), 700);
});

test("formatClock writes HH:MM:SS and rounds partial seconds up", () => {
  const cases: Array<[number, string]> = [
    [0, "00:00:00"],
    [1, "00:00:01"],
    [1000, "00:00:01"],
    [1001, "00:00:02"],
    [59_999, "00:01:00"],
    [3_600_000, "01:00:00"],
    [-500, "00:00:00"],
    [(99 * 3600 + 59 * 60 + 59) * 1000, "99:59:59"],
  ];
  for (const [ms, expected] of cases) assert.equal(formatClock(ms), expected, `${ms} ms`);
});

test("durationFromParts turns hours, minutes and seconds into seconds", () => {
  const cases: Array<[string, string, string, number]> = [
    ["", "", "30", 30],
    ["1", "2", "3", 3723],
    ["", "25", "", 1500],
    ["0", "0", "59", 59],
    ["", "", "59", 59],
    ["99", "59", "59", MAX_DURATION_SEC],
  ];
  for (const [h, m, s, expected] of cases) assert.equal(durationFromParts(h, m, s), expected, `${h}:${m}:${s}`);
});

test("durationFromParts rejects empty, out-of-range, negative and fractional input", () => {
  const cases: Array<[string, string, string]> = [
    ["", "", ""],
    ["0", "0", "0"],
    ["", "60", "0"],
    ["", "0", "60"],
    ["-1", "0", "5"],
    ["1.5", "0", "0"],
    ["abc", "0", "0"],
    ["100", "0", "0"],
  ];
  for (const [h, m, s] of cases) assert.equal(durationFromParts(h, m, s), null, `${h}:${m}:${s}`);
});
