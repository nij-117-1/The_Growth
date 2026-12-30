/**
 * Tests for the theoretical question progress summary.
 * Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/theoretical-progress.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { describeTheoreticalProgress, summarizeTheoreticalProgress } from "./theoretical-progress";

const questions = [{ question_text: "Q1" }, { question_text: "Q2" }, { question_text: "Q3" }];

test("no saved items: nothing answered, nothing graded, first question is next", () => {
  const progress = summarizeTheoreticalProgress(questions, {});
  assert.deepEqual(progress, { total: 3, answered: 0, graded: 0, averageScore: null, nextIndex: 0 });
});

test("blank answers do not count as answered", () => {
  const progress = summarizeTheoreticalProgress(questions, { Q1: { answer: "   " }, Q2: { answer: "Using queues" } });
  assert.equal(progress.answered, 1);
});

test("average is the mean of graded scores, rounded to one decimal", () => {
  const progress = summarizeTheoreticalProgress(questions, {
    Q1: { answer: "a", grade: { score: 7 } },
    Q2: { answer: "b", grade: { score: 8 } },
    Q3: { answer: "c", grade: { score: 8 } },
  });
  assert.equal(progress.graded, 3);
  assert.equal(progress.averageScore, 7.7);
  assert.equal(progress.nextIndex, null);
});

test("next is the first ungraded question, even when a later one is graded", () => {
  const progress = summarizeTheoreticalProgress(questions, {
    Q1: { answer: "a", grade: { score: 6 } },
    Q3: { answer: "c", grade: { score: 9 } },
  });
  assert.equal(progress.nextIndex, 1);
  assert.equal(progress.graded, 2);
});

test("an answered but ungraded question is still the next one", () => {
  const progress = summarizeTheoreticalProgress(questions, { Q1: { answer: "a" } });
  assert.equal(progress.answered, 1);
  assert.equal(progress.nextIndex, 0);
});

test("empty set has no next question and no text", () => {
  const progress = summarizeTheoreticalProgress([], {});
  assert.equal(progress.nextIndex, null);
  assert.equal(describeTheoreticalProgress(progress), "");
});

test("description covers answered, graded and all-graded states", () => {
  assert.equal(
    describeTheoreticalProgress(summarizeTheoreticalProgress(questions, {})),
    "Answer a question, then grade it to see your score.",
  );
  assert.equal(
    describeTheoreticalProgress(summarizeTheoreticalProgress(questions, { Q1: { answer: "a" } })),
    "1 of 3 answered. Grade them to see your score.",
  );
  assert.equal(
    describeTheoreticalProgress(
      summarizeTheoreticalProgress(questions, { Q1: { answer: "a", grade: { score: 7 } }, Q2: { answer: "b", grade: { score: 8 } } }),
    ),
    "2 of 3 graded · average 7.5 / 10",
  );
});
