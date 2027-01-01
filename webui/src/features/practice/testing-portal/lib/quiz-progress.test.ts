/**
 * Tests for summarizeQuiz. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/quiz-progress.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { McqItem } from "../types";
import { summarizeQuiz } from "./quiz-progress";

function item(text: string, correct: "A" | "B" | "C" | "D"): McqItem {
  return {
    question_text: text,
    options: { A: "a", B: "b", C: "c", D: "d" },
    correct_answer: correct,
    explanation: "Because.",
    hint: "",
  };
}

const set = [item("q1", "A"), item("q2", "B"), item("q3", "C"), item("q4", "D")];

test("an unanswered set has no score and no misses", () => {
  assert.deepEqual(summarizeQuiz(set, {}), { total: 4, answered: 0, right: 0, wrong: 0, sureWrong: [] });
});

test("counts right and wrong answers", () => {
  const progress = summarizeQuiz(set, { q1: { selected: "A" }, q2: { selected: "C" } });
  assert.deepEqual(progress, { total: 4, answered: 2, right: 1, wrong: 1, sureWrong: [] });
});

test("a wrong answer marked sure is listed by its position in the set", () => {
  const progress = summarizeQuiz(set, {
    q2: { selected: "A", confidence: "sure" },
    q4: { selected: "D", confidence: "sure" },
    q3: { selected: "A", confidence: "guess" },
  });
  assert.deepEqual(progress.sureWrong, [1]);
  assert.equal(progress.wrong, 2);
  assert.equal(progress.right, 1);
});

test("a right answer marked sure is not a miss", () => {
  const progress = summarizeQuiz(set, { q1: { selected: "A", confidence: "sure" } });
  assert.deepEqual(progress.sureWrong, []);
  assert.equal(progress.right, 1);
});

test("a confidence without an answer does not count as answered", () => {
  const progress = summarizeQuiz(set, { q1: { confidence: "sure" } });
  assert.equal(progress.answered, 0);
  assert.deepEqual(progress.sureWrong, []);
});

test("saved answers from before confidence existed still count", () => {
  const progress = summarizeQuiz(set, { q2: { selected: "A" } });
  assert.deepEqual(progress, { total: 4, answered: 1, right: 0, wrong: 1, sureWrong: [] });
});

test("answers for questions no longer in the set are ignored", () => {
  const progress = summarizeQuiz(set, { gone: { selected: "A", confidence: "sure" } });
  assert.deepEqual(progress, { total: 4, answered: 0, right: 0, wrong: 0, sureWrong: [] });
});
