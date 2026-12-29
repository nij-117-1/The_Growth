import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { GROCERIES, pickWords } from "./generate";
import { MAX_LEVEL, nextLevel, sizeFor, standings } from "./levels";
import { scoreInOrder } from "./score";
import { EXERCISES, isDrillActivity } from "./exercises";

// The shopping list drill: the study list is drawn from GROCERIES, sized by level, and marked in order.

test("the grocery pool has distinct, lower-case, single-word items", () => {
  assert.equal(new Set(GROCERIES).size, GROCERIES.length);
  for (const item of GROCERIES) assert.match(item, /^[a-z]+$/, item);
});

test("every level gives a distinct list of the right length from the grocery pool", () => {
  for (let level = 1; level <= MAX_LEVEL; level++) {
    for (let seed = 1; seed <= 30; seed++) {
      const items = pickWords(createRng(seed), sizeFor("list", level), GROCERIES);
      assert.equal(items.length, sizeFor("list", level), `level ${level}, seed ${seed}`);
      assert.equal(new Set(items).size, items.length, `level ${level}, seed ${seed} repeats an item`);
      for (const item of items) assert.ok(GROCERIES.includes(item), item);
    }
  }
});

test("the same seed gives the same list, so a round can be shown again", () => {
  assert.deepEqual(pickWords(createRng(42), 8, GROCERIES), pickWords(createRng(42), 8, GROCERIES));
});

test("the list drill is a valid drill with its own page", () => {
  assert.equal(isDrillActivity("list"), true);
  assert.equal(EXERCISES.list.href, "/remember/memory/list");
});

test("typing the list back in order marks each position, ignoring case and punctuation", () => {
  const expected = ["milk", "eggs", "bread"];
  const perfect = scoreInOrder(expected, ["Milk", " eggs. ", "BREAD"]);
  assert.deepEqual([perfect.correct, perfect.total], [3, 3]);

  // Right items in the wrong order only count where they sit in the right place.
  const swapped = scoreInOrder(expected, ["eggs", "milk", "bread"]);
  assert.deepEqual([swapped.correct, swapped.total], [1, 3]);
  assert.deepEqual(swapped.marks.map((m) => m.ok), [false, false, true]);
});

test("missing or blank items are wrong and do not shift later items", () => {
  const cases: Array<[string, string[], number]> = [
    ["nothing typed", [], 0],
    ["blank first item", ["", "eggs", "bread"], 2],
    ["a skipped item", ["milk", "", "bread"], 2],
    ["extra items are ignored", ["milk", "eggs", "bread", "tea"], 3],
  ];
  for (const [label, typed, correct] of cases) {
    assert.equal(scoreInOrder(["milk", "eggs", "bread"], typed).correct, correct, label);
  }
});

test("the list drill's rounds move its own level and nothing else", () => {
  const at = "2026-01-01T00:00:00.000Z";
  const result = standings([
    { at, kind: "memory", activity: "list", correct: 4, total: 4, ms: 10 },
    { at, kind: "memory", activity: "list", correct: 4, total: 4, ms: 10 },
    { at, kind: "memory", activity: "words", correct: 1, total: 6, ms: 10 },
  ]);
  assert.deepEqual(result.list, { level: 3, last: { correct: 4, total: 4 } });
  assert.deepEqual(result.words, { level: 1, last: { correct: 1, total: 6 } });
  assert.deepEqual(result.numbers, { level: 1, last: null });
});

test("a weak list round lowers the level, but never below 1", () => {
  assert.equal(nextLevel(5, 1, 4), 4);
  assert.equal(nextLevel(1, 0, 4), 1);
});
