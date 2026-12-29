import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanPair, DEFAULT_PAIR, MAX_WORD, mixerTask, pickPair, pickWord, WORDS, type Pair } from "./mixer";

const LOW = () => 0;
const HIGH = () => 0.999999;

test("word list has no duplicates and a usable size", () => {
  assert.equal(new Set(WORDS).size, WORDS.length);
  assert.ok(WORDS.length >= 10);
  for (const word of WORDS) assert.equal(word, word.trim());
});

test("DEFAULT_PAIR is two different words from the list", () => {
  assert.notEqual(DEFAULT_PAIR[0], DEFAULT_PAIR[1]);
  assert.ok(WORDS.includes(DEFAULT_PAIR[0]) && WORDS.includes(DEFAULT_PAIR[1]));
});

test("pickWord returns the first and last allowed word at the random extremes", () => {
  const allowed = WORDS.filter((word) => word !== WORDS[0]);
  assert.equal(pickWord([WORDS[0]], LOW), allowed[0]);
  assert.equal(pickWord([WORDS[0]], HIGH), allowed[allowed.length - 1]);
});

test("pickWord never returns a word from the avoid list", () => {
  const avoid = [WORDS[0], WORDS[5], WORDS[10]];
  for (let i = 0; i < 200; i++) {
    const random = () => i / 200;
    assert.ok(!avoid.includes(pickWord(avoid, random)));
  }
});

test("pickWord with an empty avoid list can return any word", () => {
  assert.equal(pickWord([], LOW), WORDS[0]);
  assert.equal(pickWord([], HIGH), WORDS[WORDS.length - 1]);
});

test("pickPair gives two different words and avoids the previous pair", () => {
  const previous: Pair = [WORDS[0], WORDS[1]];
  for (let i = 0; i < 200; i++) {
    const random = () => i / 200;
    const [a, b] = pickPair(previous, random);
    assert.notEqual(a, b);
    assert.ok(!previous.includes(a));
    assert.ok(!previous.includes(b));
  }
});

test("pickPair uses the default Math.random when no random is passed", () => {
  const [a, b] = pickPair(DEFAULT_PAIR);
  assert.notEqual(a, b);
  assert.ok(WORDS.includes(a) && WORDS.includes(b));
});

test("mixerTask trims the words and puts them in the task", () => {
  assert.equal(mixerTask(["  kite ", "museum"]), "Combine “kite” and “museum” into one new idea.");
});

test("cleanPair keeps only usable AI pairs", () => {
  const cases: Array<[string, { first: string; second: string }, Pair, Pair | null]> = [
    ["trims both words", { first: " kite ", second: "museum" }, DEFAULT_PAIR, ["kite", "museum"]],
    ["blank first word", { first: "", second: "museum" }, DEFAULT_PAIR, null],
    ["blank second word", { first: "kite", second: "   " }, DEFAULT_PAIR, null],
    ["same word, other case", { first: "kite", second: "Kite" }, DEFAULT_PAIR, null],
    ["first word in previous pair", { first: "umbrella", second: "tent" }, DEFAULT_PAIR, null],
    ["second word in previous pair", { first: "tent", second: "LIBRARY" }, DEFAULT_PAIR, null],
    ["word of exactly the limit", { first: "a".repeat(MAX_WORD), second: "tent" }, DEFAULT_PAIR, ["a".repeat(MAX_WORD), "tent"]],
    ["word one over the limit", { first: "a".repeat(MAX_WORD + 1), second: "tent" }, DEFAULT_PAIR, null],
    ["long word only after trimming", { first: `  ${"a".repeat(MAX_WORD)}  `, second: "tent" }, DEFAULT_PAIR, ["a".repeat(MAX_WORD), "tent"]],
  ];
  for (const [name, raw, previous, expected] of cases) {
    assert.deepEqual(cleanPair(raw, previous), expected, name);
  }
});
