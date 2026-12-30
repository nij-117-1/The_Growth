import assert from "node:assert/strict";
import { test } from "node:test";
import { addResult, describe, normalizeResults, shareRight, trends, type SessionResult } from "./results";

const item = (key: string, at: string, correct: number): SessionResult => ({ key, at, area: "think", activity: "Daily Mix", correct, total: 8 });

test("same key replaces, damaged entries are dropped", () => {
  const list = addResult([item("a", "2026-01-01T10:00:00Z", 2)], item("a", "2026-01-02T10:00:00Z", 5));
  assert.equal(list.length, 1);
  assert.equal(list[0].correct, 5);
  assert.deepEqual(normalizeResults([null, { key: 1 }]), []);
});

test("compares the last four weeks with the four before", () => {
  const [trend] = trends([item("a", "2026-01-05T10:00:00Z", 4), item("b", "2026-02-10T10:00:00Z", 6)], new Date("2026-02-15T10:00:00Z"));
  assert.equal(trend.now.correct, 6);
  assert.equal(trend.before.correct, 4);
  assert.equal(describe("think", trend.now), "75% right (6 of 8) · 1 session");
  assert.equal(describe("think", { sessions: 0, correct: 0, total: 0 }), null);
});

test("bars only for right-or-wrong areas, rounded and capped", () => {
  assert.equal(shareRight("think", { sessions: 1, correct: 6, total: 8 }), 75);
  assert.equal(shareRight("maths", { sessions: 0, correct: 0, total: 0 }), null);
  assert.equal(shareRight("ideas", { sessions: 1, correct: 5, total: 3 }), null);
  assert.equal(shareRight("focus", { sessions: 1, correct: 20, total: 2 }), null);
  assert.equal(shareRight("memory", { sessions: 1, correct: 9, total: 8 }), 100);
});
