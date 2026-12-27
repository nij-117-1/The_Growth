/**
 * Tests for the past-questions helpers. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/pastQuestions.test.ts')"
 *
 * These helpers store nothing and read no user data, so the skill rule does not apply here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_PAST_QUESTIONS, recentPastQuestions, splitPastQuestions } from "./pastQuestions";

test("splits one question per line, trims spaces and accepts Windows line endings", () => {
  assert.deepEqual(splitPastQuestions(" Q1 \r\nQ2\n\n  Q3 "), ["Q1", "Q2", "Q3"]);
});

test("an empty or blank box gives no questions (empty state)", () => {
  assert.deepEqual(splitPastQuestions(""), []);
  assert.deepEqual(splitPastQuestions(" \n  \n"), []);
  assert.deepEqual(recentPastQuestions(""), []);
});

test("sends only the most recent questions to the model", () => {
  const lines = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7"].join("\n");
  assert.equal(MAX_PAST_QUESTIONS, 5);
  assert.deepEqual(recentPastQuestions(lines), ["Q3", "Q4", "Q5", "Q6", "Q7"]);
});

test("keeps every question when there are fewer than the limit", () => {
  assert.deepEqual(recentPastQuestions("Q1\nQ2"), ["Q1", "Q2"]);
});

test("blank lines never count towards the limit (error path: bad input is ignored, not thrown)", () => {
  const padded = "\n\nQ1\n\n\nQ2\n  \n";
  assert.deepEqual(recentPastQuestions(padded), ["Q1", "Q2"]);
});
