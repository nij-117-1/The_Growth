import { test } from "node:test";
import assert from "node:assert/strict";
import { isCorrectEntry, isDoneEntry, letterCount, letterHint, splitAtBlank, summarise } from "./fib-progress";
import type { FibAnswer, FibQuestion } from "../types";

const question = (sentence: string, correct_word: string): FibQuestion => ({ sentence, correct_word, hint: "", context_clue: "" });
const right: FibAnswer = { answer: "blue", evaluation: { is_correct: true, status: "correct", feedback: "", improvement_tip: null } };
const wrong: FibAnswer = { answer: "red", evaluation: { is_correct: false, status: "wrong", feedback: "", improvement_tip: null } };

test("splitAtBlank splits around the first gap of three or more underscores", () => {
  assert.deepEqual(splitAtBlank("I ___ tea."), { before: "I ", after: " tea." });
  assert.deepEqual(splitAtBlank("We ____ milk and ___ bread."), { before: "We ", after: " milk and ___ bread." });
  assert.equal(splitAtBlank("I drink tea."), null);
  assert.equal(splitAtBlank("I __ tea."), null, "two underscores are not a gap");
});

test("letterHint shows the first letter and keeps spaces in phrases", () => {
  assert.equal(letterHint("green"), "g____");
  assert.equal(letterHint("ir de compras"), "i_ __ _______");
  assert.equal(letterHint("  dolor "), "d____", "outer spaces are ignored");
});

test("letterCount does not count spaces", () => {
  assert.equal(letterCount("green"), 5);
  assert.equal(letterCount("ir de compras"), 11);
  assert.equal(letterCount("é"), 1, "accented letters count once");
});

test("a sentence is done when it is revealed or right, and correct only when not revealed", () => {
  assert.equal(isDoneEntry(right), true);
  assert.equal(isDoneEntry({ answer: "", revealed: true }), true);
  assert.equal(isDoneEntry(wrong), false);
  assert.equal(isDoneEntry(undefined), false);
  assert.equal(isCorrectEntry(right), true);
  assert.equal(isCorrectEntry({ ...right, revealed: true }), false);
  assert.equal(isCorrectEntry(wrong), false);
});

test("summarise counts correct answers and lists every sentence not right", () => {
  const questions = [question("A ___.", "one"), question("B ___.", "two"), question("C ___.", "three")];
  const summary = summarise(questions, { 0: right, 1: { answer: "", revealed: true }, 2: wrong });
  assert.equal(summary.total, 3);
  assert.equal(summary.done, 2, "the wrong one is not done yet");
  assert.equal(summary.correct, 1);
  assert.deepEqual(summary.missed.map((m) => m.index), [1, 2]);
  assert.equal(summary.missed[0].question.correct_word, "two");
});

test("summarise with no progress misses everything and has nothing done", () => {
  const summary = summarise([question("A ___.", "one")], {});
  assert.deepEqual(summary, { total: 1, done: 0, correct: 0, missed: [{ index: 0, question: question("A ___.", "one") }] });
});
