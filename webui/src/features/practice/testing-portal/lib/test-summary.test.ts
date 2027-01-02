/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/test-summary.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { McqItem } from "../types";
import { summarizeTest } from "./test-summary";

const item = (text: string, correct: string): McqItem =>
  ({
    question_text: text,
    options: { A: "a", B: "b", C: "c", D: "d" },
    correct_answer: correct,
    explanation: `why ${text}`,
  }) as McqItem;

const questions = [item("one", "A"), item("two", "B"), item("three", "C")];
const answers: Record<string, string | undefined> = { one: "A", two: "D", three: undefined };
const selectedFor = (question: McqItem) => answers[question.question_text];

test("counts right answers and gives each question its status", () => {
  const summary = summarizeTest(questions, selectedFor);
  assert.equal(summary.right, 1);
  assert.equal(summary.total, 3);
  assert.deepEqual(
    summary.rows.map((row) => row.status),
    ["right", "wrong", "none"],
  );
});

test("an unanswered question still shows the right answer and its reason", () => {
  const row = summarizeTest(questions, selectedFor).rows[2];
  assert.equal(row.chosen, undefined);
  assert.equal(row.correct, "C");
  assert.equal(row.explanation, "why three");
});

test("a wrong answer keeps both the chosen option and the right one", () => {
  const row = summarizeTest(questions, selectedFor).rows[1];
  assert.equal(row.chosen, "D");
  assert.equal(row.correct, "B");
  assert.equal(row.questionText, "two");
});
