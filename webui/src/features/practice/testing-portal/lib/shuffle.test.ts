/**
 * Tests for shuffleOptions. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/shuffle.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { McqItem } from "../types";
import { shuffleOptions } from "./shuffle";

function item(correct: "A" | "B" | "C" | "D", explanation = "Because the reason applies."): McqItem {
  return {
    question_text: "Which one?",
    options: { A: "alpha", B: "bravo", C: "charlie", D: "delta" },
    correct_answer: correct,
    explanation,
  } as McqItem;
}

/** A seeded generator, so each run gives the same order. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

test("the correct answer keeps its text after shuffling", () => {
  const texts: Record<string, string> = { A: "alpha", B: "bravo", C: "charlie", D: "delta" };
  for (const correct of ["A", "B", "C", "D"] as const) {
    for (let seed = 1; seed <= 20; seed += 1) {
      const result = shuffleOptions(item(correct), seeded(seed));
      const answerText = result.options[result.correct_answer as "A" | "B" | "C" | "D"];
      assert.equal(answerText, texts[correct]);
    }
  }
});

test("the options keep the same set of texts", () => {
  const result = shuffleOptions(item("B"), seeded(7));
  assert.deepEqual(Object.values(result.options).sort(), ["alpha", "bravo", "charlie", "delta"]);
});

test("a fixed random source gives a fixed order", () => {
  // With random() always 0, the Fisher-Yates pass gives the order [1, 2, 3, 0].
  const result = shuffleOptions(item("A"), () => 0);
  assert.deepEqual(result.options, { A: "bravo", B: "charlie", C: "delta", D: "alpha" });
  assert.equal(result.correct_answer, "D");
});

test("does not change the input item", () => {
  const original = item("C");
  const snapshot = JSON.stringify(original);
  shuffleOptions(original, seeded(3));
  assert.equal(JSON.stringify(original), snapshot);
});

test("leaves the item as it is when the explanation names a letter", () => {
  const original = item("A", "Option B is wrong because it is too small.");
  assert.equal(shuffleOptions(original, seeded(5)), original);
});

test("leaves the item as it is when an option names a letter", () => {
  const original: McqItem = {
    ...item("A"),
    options: { A: "(C) is the best", B: "bravo", C: "charlie", D: "delta" },
  };
  assert.equal(shuffleOptions(original, seeded(5)), original);
});

test("leaves the item as it is for 'all of the' style options", () => {
  const original: McqItem = {
    ...item("A"),
    options: { A: "all of the above", B: "bravo", C: "charlie", D: "delta" },
  };
  assert.equal(shuffleOptions(original, seeded(9)), original);
});
