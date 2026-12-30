import { test } from "node:test";
import assert from "node:assert/strict";
import type { Countdown, TimerState } from "../types";
import { liveTimers } from "./live";

const countdowns: Countdown[] = [
  { id: "a", name: "Focus", durationSec: 1500, createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "b", name: "Break", durationSec: 300, createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "c", name: "Tea", durationSec: 180, createdAt: "2026-01-01T00:00:00.000Z" },
];

const idle: TimerState = { status: "idle", remainingMs: 300_000, endsAt: null };

test("idle countdowns are not live", () => {
  assert.deepEqual(liveTimers(countdowns, { b: idle }), []);
});

test("running, paused, and done countdowns are live, in the order they were added", () => {
  const timers: Record<string, TimerState> = {
    c: { status: "done", remainingMs: 0, endsAt: 5 },
    a: { status: "running", remainingMs: 0, endsAt: 99 },
    b: { status: "paused", remainingMs: 1000, endsAt: null },
  };
  assert.deepEqual(
    liveTimers(countdowns, timers).map((item) => [item.countdown.id, item.timer.status]),
    [
      ["a", "running"],
      ["b", "paused"],
      ["c", "done"],
    ],
  );
});

test("a countdown with no saved timer is not live", () => {
  assert.deepEqual(liveTimers(countdowns, {}), []);
});

test("a timer whose countdown was removed is not live", () => {
  const timers: Record<string, TimerState> = { gone: { status: "running", remainingMs: 0, endsAt: 99 } };
  assert.deepEqual(liveTimers(countdowns, timers), []);
});
