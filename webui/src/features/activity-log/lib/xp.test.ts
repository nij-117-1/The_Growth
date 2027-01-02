/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/activity-log/lib/xp.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "../types";
import { bonusFor, levelFor, RULES_V2_FROM, score, xpForLevel } from "./xp";

const OLD = "2026-12-30";
const NEW = "2027-01-05";

const entry = (over: Partial<ActivityEntry>): ActivityEntry => ({
  key: over.key ?? `k:${Math.random()}`,
  day: NEW,
  at: null,
  source: "learning",
  area: "knowledge",
  proof: "measured",
  label: "Quiz",
  ...over,
});

const xpOf = (...entries: ActivityEntry[]) => score(entries).total;

test("the level curve is unchanged", () => {
  assert.equal(xpForLevel(2), 100);
  assert.equal(levelFor(99).level, 1);
  assert.equal(levelFor(100).level, 2);
  assert.equal(RULES_V2_FROM, "2027-01-02");
});

test("days before the start keep the old rules", () => {
  assert.equal(xpOf(entry({ day: OLD, proof: "measured", correct: 0, total: 10 })), 30);
  assert.equal(xpOf(entry({ day: OLD, proof: "session" })), 20);
  // Old self cap: 30 a day.
  const ticks = Array.from({ length: 8 }, (_, i) => entry({ day: OLD, proof: "self", key: `t${i}` }));
  assert.equal(xpOf(...ticks), 30);
});

test("practice always earns work XP, and a good result earns the difficulty bonus", () => {
  // Normal (2) default: 20 for the work, plus 10 for a good result.
  assert.equal(xpOf(entry({ correct: 9, total: 10 })), 30);
  assert.equal(xpOf(entry({ correct: 9, total: 10, difficulty: 1 })), 25);
  assert.equal(xpOf(entry({ correct: 9, total: 10, difficulty: 3 })), 45);
  assert.equal(xpOf(entry({ correct: 9, total: 10, difficulty: 4 })), 60);
});

test("a partly good result earns less, and a tried result earns only the work XP", () => {
  assert.equal(xpOf(entry({ correct: 5, total: 10, difficulty: 2 })), 25);
  assert.equal(xpOf(entry({ correct: 3, total: 10, difficulty: 4 })), 20);
  assert.equal(xpOf(entry({ correct: 2, total: 10, difficulty: 4 })), 20);
});

test("failing at something hard still gives the 20 for the work", () => {
  assert.equal(xpOf(entry({ correct: 1, total: 10, difficulty: 4 })), 20);
});

test("no result means no bonus, so a scored entry without numbers gives 20", () => {
  assert.equal(xpOf(entry({})), 20);
  assert.equal(bonusFor({ correct: 5, total: 0 }), 0);
});

test("one help halves the bonus, two or more remove it, and the 20 stays", () => {
  assert.equal(xpOf(entry({ correct: 10, total: 10, difficulty: 4, help: 1 })), 40);
  assert.equal(xpOf(entry({ correct: 10, total: 10, difficulty: 4, help: 2 })), 20);
  assert.equal(xpOf(entry({ correct: 10, total: 10, difficulty: 4, help: 5 })), 20);
});

test("a missing difficulty counts as Normal", () => {
  assert.equal(xpOf(entry({ correct: 10, total: 10 })), xpOf(entry({ correct: 10, total: 10, difficulty: 2 })));
});

test("unscored entries give no XP", () => {
  assert.equal(xpOf(entry({ proof: "self", scored: false })), 0);
  assert.equal(xpOf(entry({ proof: "session", scored: false })), 0);
});

test("the same app and label earns full XP for 3 entries a day, then nothing", () => {
  const same = Array.from({ length: 5 }, (_, i) => entry({ key: `r${i}`, source: "learning", label: "Memory round", proof: "session" }));
  assert.equal(xpOf(...same), 60);
  // A different label is a different repeat group.
  assert.equal(xpOf(...same, entry({ key: "other", source: "learning", label: "Other", proof: "session" })), 80);
  // The next day starts again.
  assert.equal(xpOf(...same, entry({ key: "next", day: "2027-01-06", source: "learning", label: "Memory round", proof: "session" })), 80);
});

test("ticks keep their own daily cap in v2", () => {
  const ticks = Array.from({ length: 8 }, (_, i) => entry({ key: `t${i}`, proof: "self" }));
  assert.equal(xpOf(...ticks), 30);
});

test("area levels use the same curve as the overall level", () => {
  // Two good Expert results in Mind: 60 + 60 = 120 XP, which is level 2 (starts at 100).
  const result = score([
    entry({ key: "a", correct: 10, total: 10, difficulty: 4, area: "mind" }),
    entry({ key: "b", correct: 10, total: 10, difficulty: 4, area: "mind" }),
  ]);
  assert.equal(result.areas.mind, 120);
  assert.equal(result.areaLevels.mind, 2);
  assert.equal(result.areaLevels.body, 1);
});
