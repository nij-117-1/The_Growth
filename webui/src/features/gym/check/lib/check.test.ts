import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compare, describeScore, digitRun, normalizeResults, reasoningItems, scoreRecall, signed, spanStart, spanStep,
  speedRound, suggestedNext, trendOf, wordList, WORDS, REASONING_ITEMS, SPAN_MAX, SYMBOL_COUNT, WORD_COUNT, type CheckResult,
} from "./check";

const result = (over: Partial<CheckResult>): CheckResult => ({
  id: "a", at: "2026-01-01T00:00:00.000Z", words: null, span: null, speed: null, reasoning: null, ...over,
});

test("trend keeps one part's scores, oldest first, and skips parts that were not done", () => {
  const history = [
    result({ id: "1", at: "2026-01-01T00:00:00.000Z", words: { correct: 5, total: 12 } }),
    result({ id: "2", at: "2026-02-01T00:00:00.000Z", span: 4 }),
    result({ id: "3", at: "2026-03-01T00:00:00.000Z", words: { correct: 7, total: 12 } }),
  ];
  assert.deepEqual(trendOf(history, "words").map((p) => p.value), [5, 7]);
  assert.deepEqual(trendOf(history, "span").map((p) => p.value), [4]);
  assert.deepEqual(trendOf(history, "reasoning"), []);
  assert.deepEqual(trendOf(history, "words", 1).map((p) => p.value), [7]);
});

test("the suggested next check-in is 30 days after the last one", () => {
  assert.equal(suggestedNext("2026-01-01T00:00:00.000Z"), "2026-01-31T00:00:00.000Z");
});

test("word lists are unique, seeded and fresh", () => {
  assert.equal(new Set(WORDS).size, WORDS.length);
  for (const word of WORDS) assert.match(word, /^[a-z]+$/);
  assert.equal(new Set(wordList(1)).size, WORD_COUNT);
  assert.deepEqual(wordList(1), wordList(1));
  assert.notDeepEqual(wordList(1), wordList(2));
});

test("recall ignores case, order, repeats and plurals", () => {
  assert.equal(scoreRecall(["apple", "box", "egg"], "Eggs, APPLE apple\nboxes pear"), 3);
  assert.equal(scoreRecall(["apple"], "  "), 0);
});

test("digit runs have the length and no doubles", () => {
  for (let seed = 0; seed < 100; seed++) {
    const run = digitRun(seed, 12);
    assert.match(run, /^\d{12}$/);
    assert.doesNotMatch(run, /(\d)\1/);
  }
});

test("span stops after two misses or at the maximum", () => {
  let state = spanStep(spanStart, true);
  assert.deepEqual([state.best, state.length], [3, 4]);
  state = spanStep(state, false);
  assert.deepEqual([state.length, state.done], [4, false]);
  assert.deepEqual([spanStep(state, false).done, spanStep(state, false).best], [true, 3]);
  let top = spanStart;
  while (!top.done) top = spanStep(top, true);
  assert.equal(top.best, SPAN_MAX);
});

test("speed round pairs every symbol and never repeats in a row", () => {
  const { order, items } = speedRound(7);
  assert.equal(new Set(order).size, SYMBOL_COUNT);
  assert.ok(items.every((item, i) => order.includes(item) && item !== items[i - 1]));
});

test("reasoning items are fixed in kind and answerable", () => {
  const items = reasoningItems(3);
  assert.equal(items.length, REASONING_ITEMS);
  assert.deepEqual(items.map((q) => q.kind), reasoningItems(99).map((q) => q.kind));
  for (const q of items) assert.ok(q.options[q.answer]);
});

test("comparison skips parts that were not done", () => {
  const history = [result({ span: 5 }), result({}), result({ span: 7 }), result({ span: 6 })];
  assert.deepEqual(compare(history, "span"), { fromFirst: 1, fromPrevious: -1 });
  assert.deepEqual(compare(history, "words"), { fromFirst: null, fromPrevious: null });
  assert.deepEqual(compare([result({ span: 5 }), result({})], "span"), { fromFirst: null, fromPrevious: null });
  assert.equal(signed(0), "no change");
  assert.equal(describeScore(result({ speed: { correct: 9, total: 10 } }), "speed"), "9 correct, 90% accuracy");
});

test("empty history gives no comparison and skipped parts read as skipped", () => {
  assert.deepEqual(normalizeResults(undefined), []);
  assert.deepEqual(compare([], "words"), { fromFirst: null, fromPrevious: null });
  assert.equal(describeScore(result({}), "words"), "Skipped");
  assert.equal(describeScore(result({}), "span"), "Skipped");
});

test("damaged stored entries are dropped or cleared, and the rest is kept", () => {
  const list = normalizeResults([
    { id: "bad-speed", at: "2026-01-02T00:00:00.000Z", speed: { correct: 5, total: 3 }, words: { correct: 4, total: 12 } },
    { id: 7, at: "2026-01-01T00:00:00.000Z", span: 4 },
    { id: "bad-span", at: "2026-01-03T00:00:00.000Z", span: 99 },
  ]);
  assert.deepEqual(list.map((r) => r.id), ["bad-speed", "bad-span"]);
  assert.equal(list[0].speed, null);
  assert.deepEqual(list[0].words, { correct: 4, total: 12 });
  assert.equal(list[1].span, null);
});

test("stored results are validated and sorted", () => {
  const list = normalizeResults([
    result({ id: "new", at: "2026-02-01T00:00:00.000Z", words: { correct: 13, total: 12 } }),
    result({ id: "old", span: 6 }),
    { at: "nonsense" },
    null,
  ]);
  assert.deepEqual(list.map((r) => r.id), ["old", "new"]);
  assert.equal(list[1].words, null);
  assert.deepEqual(normalizeResults("x"), []);
});
