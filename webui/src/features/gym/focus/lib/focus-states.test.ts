import assert from "node:assert/strict";
import { test } from "node:test";
import { FOCUS_LIMIT, WENT, WENT_LABELS, normalizeFocus, parseRunning, spentMinutes } from "./focus";

const valid = { id: "abcd1234", at: "2026-03-01T10:00:00.000Z", task: "Read chapter 3", minutes: 25, distractions: 2, went: "good" };

test("happy path: a valid stored session is kept", () => {
  const [s] = normalizeFocus([valid]);
  assert.equal(s.task, "Read chapter 3");
  assert.equal(s.minutes, 25);
});

test("empty state: nothing stored gives an empty list", () => {
  assert.deepEqual(normalizeFocus(null), []);
  assert.deepEqual(normalizeFocus([]), []);
  assert.equal(WENT.every((w) => WENT_LABELS[w]), true);
});

test("error path: sessions with an unknown outcome are dropped, and a bad timer is ignored", () => {
  assert.deepEqual(normalizeFocus([{ ...valid, went: "great" }]), []);
  assert.equal(parseRunning(JSON.stringify({ id: "a", task: "read", planned: "25", startedAt: 0, distractions: 0 })), null);
});

test("the list keeps at most FOCUS_LIMIT sessions", () => {
  const many = Array.from({ length: FOCUS_LIMIT + 3 }, (_, i) => ({ ...valid, id: `id-${String(i).padStart(4, "0")}` }));
  assert.equal(normalizeFocus(many).length, FOCUS_LIMIT);
});

test("time spent is never negative and never above the plan", () => {
  const run = { id: "a", task: "read", planned: 10, startedAt: 1_000_000, distractions: 0 };
  assert.equal(spentMinutes(run, 0), 0);
  assert.equal(spentMinutes(run, 1_000_000 + 60 * 60_000), 10);
});
