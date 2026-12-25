import { test } from "node:test";
import assert from "node:assert/strict";
import { challengeMistake, fibMistake, mcqMistakes } from "./mistakes";

const question = { id: "1", text: "Q", options: { A: "a", B: "b", C: "c", D: "d" }, correct: "A", explanation: "why" };
const feedback = { feedback: "f", corrected_version: "bonjour", improvement_tip: null, verdict: "close" as const };

test("only wrong multiple-choice answers are remembered", () => {
  assert.deepEqual(mcqMistakes([question, question], { 0: "A", 1: "B" }).map((m) => [m.wrong, m.right]), [["b", "a"]]);
});

test("fill in the blank keeps the sentence", () => {
  const item = fibMistake({ sentence: "I ____ tea", correct_word: "drink", hint: "", context_clue: "c" }, "eat");
  assert.equal(item.right, "I drink tea");
  assert.equal(item.wrong, "I eat tea");
});

test("challenge saves target-language text only", () => {
  const result = { test_type: "translate_to_target", source_text: "hello", correct_reference: "salut" };
  assert.equal(challengeMistake(result, "bonjor", feedback)?.right, "bonjour");
  const reading = { test_type: "translate_to_native", source_text: "bonjour", correct_reference: "hello" };
  assert.equal(challengeMistake(reading, "bye", feedback), null);
  assert.equal(challengeMistake(reading, "bye", { ...feedback, verdict: "incorrect" })?.right, "bonjour");
});
