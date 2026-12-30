import { test } from "node:test";
import assert from "node:assert/strict";
import { nextLevel, nextStep, parseScores, scoreOf, upsertScore, SCORE_HISTORY_LIMIT, type ScoreEntry } from "./scores";

const entry = (id: string, score: number, total = 5): ScoreEntry => ({
  id,
  level: "B1",
  score,
  total,
  savedAt: "2026-12-30T10:00:00.000Z",
});

test("scoreOf counts answers by position", () => {
  const questions = [{ correct: "A" }, { correct: "B" }, { correct: "C" }];
  assert.deepEqual(scoreOf(questions, { 0: "A", 1: "A", 2: "C" }), { score: 2, total: 3 });
  assert.deepEqual(scoreOf(questions, {}), { score: 0, total: 3 });
});

test("the next level follows the CEFR order and stops at C2", () => {
  assert.equal(nextLevel("A1"), "A2");
  assert.equal(nextLevel("B2"), "C1");
  assert.equal(nextLevel("C2"), null);
  assert.equal(nextLevel(undefined), null);
});

test("a score of 4 in 5 suggests the next level, as a suggestion", () => {
  assert.deepEqual(nextStep(4, 5, "B1"), { kind: "up", level: "B2" });
  assert.deepEqual(nextStep(5, 5, "B1"), { kind: "up", level: "B2" });
});

test("a lower score points to the questions missed", () => {
  assert.deepEqual(nextStep(3, 5, "B1"), { kind: "review", missed: 2 });
  assert.deepEqual(nextStep(0, 1, "A1"), { kind: "review", missed: 1 });
});

test("at the top level a good score is only praised", () => {
  assert.deepEqual(nextStep(5, 5, "C2"), { kind: "ready" });
  assert.deepEqual(nextStep(5, 5, undefined), { kind: "ready" });
});

test("checking the same set again replaces its row and keeps newest first", () => {
  const first = upsertScore([], entry("set-1", 2));
  const second = upsertScore(first, entry("set-2", 4));
  const again = upsertScore(second, entry("set-1", 5));
  assert.deepEqual(again.map((item) => [item.id, item.score]), [
    ["set-1", 5],
    ["set-2", 4],
  ]);
});

test("the history keeps at most the limit", () => {
  let entries: ScoreEntry[] = [];
  for (let i = 0; i < SCORE_HISTORY_LIMIT + 3; i++) entries = upsertScore(entries, entry(`set-${i}`, 3));
  assert.equal(entries.length, SCORE_HISTORY_LIMIT);
  assert.equal(entries[0].id, `set-${SCORE_HISTORY_LIMIT + 2}`);
});

test("damaged stored entries are dropped, good ones kept", () => {
  const good = entry("set-1", 4);
  const parsed = parseScores([
    good,
    { ...good, id: "bad-level", level: "Z9" },
    { ...good, id: "too-high", score: 9 },
    "nonsense",
    null,
  ]);
  assert.deepEqual(parsed.map((item) => item.id), ["set-1"]);
  assert.deepEqual(parseScores({ not: "a list" }), []);
  assert.deepEqual(parseScores(undefined), []);
});
