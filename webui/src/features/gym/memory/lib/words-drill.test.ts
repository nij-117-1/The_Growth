import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { pickWords, WORDS } from "./generate";
import { nextLevel, sizeFor, standings, MAX_LEVEL } from "./levels";
import { scoreAnyOrder } from "./score";

const LIST = ["apple", "drum", "owl", "tiger"];

test("typed words are matched in any order, ignoring case, spacing and punctuation", () => {
  const cases: Array<[string, number]> = [
    ["owl drum apple tiger", 4],
    ["TIGER, Owl; drum.  apple", 4],
    ["apple\ndrum\nowl", 3],
    ["  apple   drum  ", 2],
    ["apple, drum, owl, tiger, apple", 4],
    ["", 0],
    ["   \n  ", 0],
    ["zebra lion", 0],
  ];
  for (const [input, correct] of cases) {
    assert.equal(scoreAnyOrder(LIST, input).correct, correct, JSON.stringify(input));
  }
});

test("words typed with a mix of spaces and commas are all counted", () => {
  const cases: Array<[string, number]> = [
    ["apple drum, owl", 3],
    ["apple, drum owl", 3],
    ["apple drum; owl\ntiger", 4],
  ];
  for (const [input, correct] of cases) {
    const score = scoreAnyOrder(LIST, input);
    assert.equal(score.correct, correct, JSON.stringify(input));
    assert.deepEqual(score.extra, [], JSON.stringify(input));
  }
});

test("a word typed twice only counts once and the repeat is listed as extra", () => {
  const score = scoreAnyOrder(LIST, "apple apple drum");
  assert.equal(score.correct, 2);
  assert.deepEqual(score.extra, ["apple"]);
});

test("every mark says what was expected and what was typed", () => {
  const score = scoreAnyOrder(["apple", "drum"], "drum");
  assert.equal(score.total, 2);
  assert.deepEqual(score.marks, [
    { expected: "apple", typed: "", ok: false },
    { expected: "drum", typed: "drum", ok: true },
  ]);
});

test("word counts follow the level: 6 at level 1, up by 2 each level, 24 at the top", () => {
  const sizes = Array.from({ length: MAX_LEVEL }, (_, i) => sizeFor("words", i + 1));
  assert.deepEqual(sizes, [6, 8, 10, 12, 14, 16, 18, 20, 22, 24]);
});

test("a round at each level draws that many distinct words from the list", () => {
  for (let level = 1; level <= MAX_LEVEL; level += 1) {
    const words = pickWords(createRng(level * 11), sizeFor("words", level));
    assert.equal(words.length, sizeFor("words", level), `level ${level}`);
    assert.equal(new Set(words).size, words.length, `level ${level} repeats a word`);
    for (const word of words) assert.ok(WORDS.includes(word), `${word} is not in the list`);
  }
});

test("the same seed gives the same round and a different seed gives a different one", () => {
  const first = pickWords(createRng(42), 12);
  assert.deepEqual(pickWords(createRng(42), 12), first);
  assert.notDeepEqual(pickWords(createRng(43), 12), first);
});

test("words level goes up on a strong round, down on a weak one, and holds in between", () => {
  const table: Array<[number, number, number, number]> = [
    [1, 6, 6, 2],
    [1, 5, 6, 2],
    [3, 4, 6, 3],
    [3, 2, 6, 2],
    [1, 0, 6, 1],
    [5, 0, 6, 4],
    [10, 6, 6, 10],
  ];
  for (const [level, correct, total, expected] of table) {
    assert.equal(nextLevel(level, correct, total), expected, `${level} ${correct}/${total}`);
  }
});

test("words standings ignore other exercises and a broken log entry", () => {
  const at = "2026-01-01T00:00:00.000Z";
  const result = standings([
    { at, kind: "memory", activity: "numbers", correct: 4, total: 4, ms: 10 },
    { at, kind: "memory", activity: "words", correct: 4, total: 6, ms: 10 },
    { at, kind: "memory", activity: "unknown", correct: 9, total: 9, ms: 10 },
  ]);
  assert.deepEqual(result.words, { level: 1, last: { correct: 4, total: 6 } });
  assert.deepEqual(result.numbers, { level: 2, last: { correct: 4, total: 4 } });
});
