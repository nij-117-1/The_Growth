import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { makeDigits, makePeople, pickWords, WORDS, GROCERIES, FEATURES } from "./generate";
import { nextLevel, sizeFor, standings, MAX_LEVEL } from "./levels";
import { normalizePalaces, palaceProblem, parsePlaces } from "./palace";
import { scoreAnyOrder, scoreDigits, scoreInOrder } from "./score";

test("generation is seeded, sized and distinct", () => {
  assert.deepEqual(pickWords(createRng(7), 10), pickWords(createRng(7), 10));
  assert.equal(new Set(pickWords(createRng(3), sizeFor("words", MAX_LEVEL))).size, 24);
  assert.equal(new Set(WORDS).size, WORDS.length);
  assert.equal(new Set(GROCERIES).size, GROCERIES.length);
  assert.match(makeDigits(createRng(1), 9), /^\d{9}$/);
  const people = makePeople(createRng(5), sizeFor("names", MAX_LEVEL));
  assert.equal(people.length, FEATURES.length);
  assert.equal(new Set(people.map((p) => p.name)).size, people.length);
  assert.equal(new Set(people.map((p) => p.feature)).size, people.length);
});

test("any-order recall ignores case and spacing and counts each word once", () => {
  const score = scoreAnyOrder(["apple", "drum", "owl"], " OWL,  Apple , apple, cat");
  assert.equal(score.correct, 2);
  assert.deepEqual(score.extra, ["apple", "cat"]);
  assert.equal(scoreAnyOrder(["apple", "drum"], "drum apple").correct, 2);
  assert.equal(scoreAnyOrder(["apple"], "").correct, 0);
});

test("ordered and digit recall mark by position", () => {
  assert.equal(scoreInOrder(["milk", "eggs", "tea"], [" Milk ", "tea", "eggs"]).correct, 1);
  assert.equal(scoreInOrder(["milk", "eggs"], ["", "eggs"]).correct, 1);
  const digits = scoreDigits("40712", "407 2");
  assert.deepEqual([digits.correct, digits.total], [3, 5]);
});

test("level moves on strong and weak rounds and stays in range", () => {
  assert.equal(nextLevel(3, 8, 10), 4);
  assert.equal(nextLevel(3, 5, 10), 3);
  assert.equal(nextLevel(3, 4, 10), 2);
  assert.equal(nextLevel(1, 0, 5), 1);
  assert.equal(nextLevel(MAX_LEVEL, 5, 5), MAX_LEVEL);
});

test("standings replay only memory rounds", () => {
  const at = "2026-01-01T00:00:00.000Z";
  const result = standings([
    { at, kind: "memory", activity: "words", correct: 6, total: 6, ms: 10 },
    { at, kind: "think", activity: "words", correct: 0, total: 6, ms: 10 },
    { at, kind: "memory", activity: "words", correct: 5, total: 8, ms: 10 },
  ]);
  assert.deepEqual(result.words, { level: 2, last: { correct: 5, total: 8 } });
  assert.deepEqual(result.palace, { level: 1, last: null });
});

test("palaces need a name and 3 to 20 places", () => {
  assert.deepEqual(parsePlaces(" door \n\n sofa \n"), ["door", "sofa"]);
  assert.ok(palaceProblem("Flat", ["a", "b"]));
  assert.ok(palaceProblem(" ", ["a", "b", "c"]));
  assert.ok(palaceProblem("Flat", Array(21).fill("x")));
  assert.equal(palaceProblem("Flat", ["a", "b", "c"]), null);
  assert.equal(normalizePalaces([{ id: "1", name: "Flat", places: ["a", "b", "c"] }, { id: "2" }, null]).length, 1);
});
