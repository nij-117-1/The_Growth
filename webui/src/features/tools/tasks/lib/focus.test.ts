// src/features/tools/tasks/lib/focus.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRemaining, initialFocus, parseCustomMinutes, pauseFocus, resetFocus, setFocusLength, startFocus, tickFocus } from "./focus";

const T0 = 1_000_000;

test("a session runs from the clock and finishes once when time is up", () => {
  let state = startFocus(initialFocus(25), T0);
  assert.equal(state.status, "running");
  assert.equal(state.endsAt, T0 + 25 * 60_000);

  state = tickFocus(state, T0 + 60_000);
  assert.equal(state.remainingMs, 24 * 60_000);
  assert.equal(state.finished, 0);

  state = tickFocus(state, T0 + 25 * 60_000);
  assert.equal(state.status, "done");
  assert.equal(state.finished, 1);

  // A later tick does not count the same session again.
  state = tickFocus(state, T0 + 26 * 60_000);
  assert.equal(state.finished, 1);
});

test("pausing keeps the time left, and resuming continues from it", () => {
  let state = startFocus(initialFocus(25), T0);
  state = pauseFocus(state, T0 + 5 * 60_000);
  assert.equal(state.status, "paused");
  assert.equal(state.remainingMs, 20 * 60_000);

  // Time passing while paused does not count down.
  state = startFocus(state, T0 + 60 * 60_000);
  assert.equal(state.endsAt, T0 + 60 * 60_000 + 20 * 60_000);
  assert.equal(state.status, "running");
});

test("starting a running session does nothing, and pausing an idle one does nothing", () => {
  const running = startFocus(initialFocus(15), T0);
  assert.equal(startFocus(running, T0 + 1000), running);
  const idle = initialFocus(15);
  assert.equal(pauseFocus(idle, T0), idle);
});

test("reset returns to a full session and keeps the count", () => {
  let state = startFocus(initialFocus(15), T0);
  state = tickFocus(state, T0 + 15 * 60_000);
  state = resetFocus(state);
  assert.equal(state.status, "idle");
  assert.equal(state.remainingMs, 15 * 60_000);
  assert.equal(state.finished, 1);
});

test("changing the length starts a fresh idle session and keeps the count", () => {
  let state = startFocus(initialFocus(25), T0);
  state = tickFocus(state, T0 + 25 * 60_000);
  const changed = setFocusLength(state, 50);
  assert.equal(changed.status, "idle");
  assert.equal(changed.durationMs, 50 * 60_000);
  assert.equal(changed.finished, 1);
});

test("formatRemaining rounds up and never goes negative", () => {
  assert.equal(formatRemaining(25 * 60_000), "25:00");
  assert.equal(formatRemaining(1), "00:01");
  assert.equal(formatRemaining(61_000), "01:01");
  assert.equal(formatRemaining(-5), "00:00");
});

test("a typed length must be a whole number of minutes from 1 to 180", () => {
  assert.equal(parseCustomMinutes("45"), 45);
  assert.equal(parseCustomMinutes(" 90 "), 90);
  assert.equal(parseCustomMinutes("1"), 1);
  assert.equal(parseCustomMinutes("180"), 180);
  for (const text of ["", "0", "181", "2.5", "-5", "abc", "1e2"]) {
    assert.equal(parseCustomMinutes(text), null, text);
  }
});

test("a custom length keeps the count and starts idle at the new length", () => {
  const changed = setFocusLength(initialFocus(25), 7);
  assert.equal(changed.durationMs, 7 * 60_000);
  assert.equal(changed.remainingMs, 7 * 60_000);
  assert.equal(changed.status, "idle");
});
