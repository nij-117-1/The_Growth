/**
 * Tests for the theoretical question output shape and the past-questions section sent to the model.
 * Run with: node /tmp/opencode/run-test.cjs src/features/practice/testing-portal/lib/theoretical-generation.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pastQuestionsSection, theoreticalOutput } from "./generation";

const item = (overrides: Record<string, unknown> = {}) => ({
  question_text: "How would you split a monolith into services?",
  focus_area: "Service boundaries",
  evaluation_criteria: "- Names the bounded contexts\n- Explains data ownership",
  ...overrides,
});

test("happy path: exactly the requested number of questions is accepted", () => {
  for (const count of [1, 2, 3, 4, 5]) {
    const questions = Array.from({ length: count }, () => item());
    assert.equal(theoreticalOutput(count).safeParse({ questions }).success, true, `count ${count}`);
  }
});

test("the model must return exactly the requested count, not fewer or more", () => {
  const schema = theoreticalOutput(2);
  assert.equal(schema.safeParse({ questions: [item()] }).success, false, "too few");
  assert.equal(schema.safeParse({ questions: [item(), item(), item()] }).success, false, "too many");
  assert.equal(schema.safeParse({ questions: [] }).success, false, "empty");
});

const badItems: [string, Record<string, unknown>][] = [
  ["question text under 10 characters", { question_text: "Why?" }],
  ["empty focus area", { focus_area: "" }],
  ["focus area over 200 characters", { focus_area: "f".repeat(201) }],
  ["criteria under 10 characters", { evaluation_criteria: "Short" }],
  ["criteria over 1500 characters", { evaluation_criteria: "c".repeat(1501) }],
];

for (const [name, override] of badItems) {
  test(`an invalid question is rejected: ${name}`, () => {
    assert.equal(theoreticalOutput(1).safeParse({ questions: [item(override)] }).success, false);
  });
}

test("the past-questions section is omitted when there are none (empty state)", () => {
  assert.equal(pastQuestionsSection([]), undefined);
});

test("past questions are sent as a numbered list, in the order given", () => {
  assert.equal(
    pastQuestionsSection(["What is CAP?", "Explain idempotency."]),
    "1. What is CAP?\n2. Explain idempotency.",
  );
});
