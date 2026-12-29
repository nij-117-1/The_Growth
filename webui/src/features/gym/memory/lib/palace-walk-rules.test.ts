import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { pickWords, WORDS } from "./generate";
import { MAX_LEVEL, nextLevel, sizeFor, standings } from "./levels";
import { MAX_PLACES, MAX_TEXT, MIN_PLACES, palaceProblem, parsePlaces } from "./palace";
import { scoreInOrder } from "./score";

const places = (count: number) => Array.from({ length: count }, (_, i) => `place ${i + 1}`);

test("palace name and place length limits are inclusive at the boundary", () => {
  const exact = "n".repeat(MAX_TEXT);
  const over = "n".repeat(MAX_TEXT + 1);
  const cases: Array<[string, string, readonly string[], string | null]> = [
    ["name at the limit", exact, places(MIN_PLACES), null],
    ["name one over the limit", over, places(MIN_PLACES), `Keep the name under ${MAX_TEXT} characters.`],
    ["place at the limit", "Flat", [exact, "b", "c"], null],
    ["place one over the limit", "Flat", [over, "b", "c"], `Keep each place under ${MAX_TEXT} characters.`],
    ["name padded with spaces counts trimmed length", ` ${exact} `, places(MIN_PLACES), null],
  ];
  for (const [label, name, list, expected] of cases) {
    assert.equal(palaceProblem(name, list), expected, label);
  }
});

test("place count limits are inclusive: 3 and 20 are fine, 2 and 21 are not", () => {
  const cases: Array<[number, string | null]> = [
    [MIN_PLACES - 1, `Add at least ${MIN_PLACES} places, one per line.`],
    [MIN_PLACES, null],
    [MAX_PLACES, null],
    [MAX_PLACES + 1, `Use at most ${MAX_PLACES} places.`],
  ];
  for (const [count, expected] of cases) {
    assert.equal(palaceProblem("Flat", places(count)), expected, `${count} places`);
  }
});

test("a blank or whitespace-only name is refused before anything else is checked", () => {
  assert.equal(palaceProblem("", []), "Give your palace a name.");
  assert.equal(palaceProblem("\t  ", places(MIN_PLACES)), "Give your palace a name.");
});

test("place text is read one per line, ignoring blanks and Windows line endings", () => {
  assert.deepEqual(parsePlaces("door\r\nsofa\r\n\r\nbed"), ["door", "sofa", "bed"]);
  assert.deepEqual(parsePlaces(""), []);
  assert.deepEqual(parsePlaces(" \n \n"), []);
  assert.deepEqual(parsePlaces("  kettle  "), ["kettle"]);
});

test("palace size goes from 3 items at level 1 to 12 at the top level", () => {
  assert.equal(sizeFor("palace", 1), MIN_PLACES);
  assert.equal(sizeFor("palace", MAX_LEVEL), 12);
  for (let level = 1; level < MAX_LEVEL; level++) {
    assert.ok(sizeFor("palace", level + 1) >= sizeFor("palace", level), `level ${level + 1} is not smaller`);
  }
});

test("palace rounds move the palace level and leave the other drills alone", () => {
  const at = "2026-01-01T00:00:00.000Z";
  const result = standings([
    { at, kind: "memory", activity: "palace", correct: 3, total: 3, ms: 10 },
    { at, kind: "memory", activity: "palace", correct: 3, total: 3, ms: 10 },
    { at, kind: "memory", activity: "palace", correct: 1, total: 3, ms: 10 },
  ]);
  assert.deepEqual(result.palace, { level: 2, last: { correct: 1, total: 3 } });
  assert.deepEqual(result.words, { level: 1, last: null });
});

test("palace level never falls below 1 or rises above the maximum", () => {
  const cases: Array<[number, number, number, number, string]> = [
    [1, 0, 3, 1, "weak round at level 1 stays at 1"],
    [MAX_LEVEL, 3, 3, MAX_LEVEL, "strong round at the top stays at the top"],
    [2, 2, 3, 2, "middle score holds the level"],
    [2, 3, 3, 3, "full marks moves up"],
    [2, 0, 0, 2, "no items recalled counts as no change"],
  ];
  for (const [level, correct, total, expected, label] of cases) {
    assert.equal(nextLevel(level, correct, total), expected, label);
  }
});

test("walk recall is judged in order, ignores case and punctuation, and treats gaps as wrong", () => {
  const score = scoreInOrder(["Anchor", "Bell", "Cabin"], ["anchor!", "", "CABIN", "extra"]);
  assert.deepEqual([score.correct, score.total], [2, 3]);
  assert.deepEqual(score.marks.map((m) => m.ok), [true, false, true]);
  assert.deepEqual(score.extra, []);
});

test("a walk with nothing typed scores zero but keeps the full total", () => {
  const score = scoreInOrder(["Anchor", "Bell", "Cabin"], []);
  assert.deepEqual([score.correct, score.total], [0, 3]);
});

test("the items for a walk are distinct and the same for the same seed", () => {
  for (const count of [MIN_PLACES, 7, 12]) {
    const items = pickWords(createRng(11), count);
    assert.equal(items.length, count);
    assert.equal(new Set(items).size, count);
    assert.ok(items.every((word) => WORDS.includes(word)));
    assert.deepEqual(pickWords(createRng(11), count), items);
  }
});
