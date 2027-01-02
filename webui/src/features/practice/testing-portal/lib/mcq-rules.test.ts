/**
 * Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/mcq-rules.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { McqItem } from "../types";
import { deadlineFor, gradeSet, isTimeUp, publicQuestions, viewOf, type McqSetRecord } from "./mcq-rules";

const question = (text: string, correct: string): McqItem => ({
  question_text: text,
  options: { A: "one", B: "two", C: "three", D: "four" },
  correct_answer: correct,
  explanation: `Because ${correct}.`,
});

const base = (over: Partial<McqSetRecord> = {}): McqSetRecord => ({
  id: "set1",
  createdAt: "2027-01-05T10:00:00.000Z",
  topic: "Python",
  difficulty: "advanced",
  mode: "practice",
  contextSetting: "",
  deadline: null,
  questions: [question("Q1", "A"), question("Q2", "B"), question("Q3", "C")],
  answers: {},
  status: "open",
  outcome: null,
  ...over,
});

test("a test's clock is the number of questions times the time for the difficulty", () => {
  // Advanced is 90 seconds a question, so 3 questions is 270 seconds.
  assert.equal(deadlineFor("2027-01-05T10:00:00.000Z", "advanced", 3), "2027-01-05T10:04:30.000Z");
  // A custom difficulty word counts as intermediate (60 seconds).
  assert.equal(deadlineFor("2027-01-05T10:00:00.000Z", "graduate-level", 2), "2027-01-05T10:02:00.000Z");
});

test("time is only up in a test, and only after the deadline", () => {
  const timed = base({ mode: "test", deadline: "2027-01-05T10:04:30.000Z" });
  assert.equal(isTimeUp(timed, Date.parse("2027-01-05T10:04:29.000Z")), false);
  assert.equal(isTimeUp(timed, Date.parse("2027-01-05T10:04:31.000Z")), true);
  assert.equal(isTimeUp(base({ deadline: null }), Date.parse("2030-01-01T00:00:00.000Z")), false);
});

test("practice scores the first answer, and each try again counts as help", () => {
  const record = base({
    answers: {
      "0": { selected: "A", firstSelected: "A", retries: 0 },
      // Wrong first, then tried again and right. The first answer is what counts.
      "1": { selected: "B", firstSelected: "C", retries: 1 },
      "2": { selected: "A", firstSelected: "A", retries: 2 },
    },
  });
  const outcome = gradeSet(record, false);
  assert.equal(outcome.right, 1);
  assert.equal(outcome.total, 3);
  assert.equal(outcome.help, 3);
  assert.equal(outcome.timedOut, false);
});

test("a test scores the final answers, and unanswered questions count as wrong", () => {
  const record = base({
    mode: "test",
    answers: {
      "0": { selected: "B", retries: 0 },
      "1": { selected: "B", retries: 0 },
    },
  });
  const outcome = gradeSet(record, true);
  assert.equal(outcome.right, 1);
  assert.equal(outcome.help, 0);
  assert.equal(outcome.timedOut, true);
});

test("the public view never carries the answer key or the reasons", () => {
  const record = base();
  const view = viewOf(record, { skillId: null, subskillId: null });
  assert.equal(view.setId, "set1");
  for (const item of view.questions) {
    assert.equal(item.correct_answer, "");
    assert.equal(item.explanation, "");
  }
  // The server's own copy still has them.
  assert.equal(record.questions[0].correct_answer, "A");
  assert.deepEqual(publicQuestions(record.questions)[1].options, { A: "one", B: "two", C: "three", D: "four" });
});
