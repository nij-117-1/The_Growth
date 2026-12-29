/**
 * Tests for the Expert Answer rules: the form limits, the model output limits, and the
 * Server Action's input check (which runs before any model call, so no network is used).
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/testing-portal/actions/generateAnswer.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AnswerFormSchema, AnswerResponseSchema, type AnswerFormValues } from "../types";
import { answerOutput } from "../lib/generation";
import { generateAnswerAction } from "./generateAnswer";

const VALID_FORM = {
  question: "How would you design a rate limiter?",
  context: "Job interview for a backend role",
  difficulty: "Expert",
  response_format: "bullet_points",
  custom_instructions: "",
};

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }): string[] =>
  result.success ? [] : (result.error?.issues ?? []).map((issue) => issue.message);

test("Expert answer form: a question of exactly 2000 characters is accepted", () => {
  const result = AnswerFormSchema.safeParse({ ...VALID_FORM, question: "q".repeat(2000) });
  assert.equal(result.success, true);
});

const LIMIT_CASES: [string, Partial<typeof VALID_FORM>, string][] = [
  ["question over 2000 characters", { question: "q".repeat(2001) }, "Use 2000 characters or fewer."],
  ["context over 200 characters", { context: "c".repeat(201) }, "Use 200 characters or fewer."],
  ["difficulty over 100 characters", { difficulty: "d".repeat(101) }, "Use 100 characters or fewer."],
  ["custom instructions over 1000 characters", { custom_instructions: "i".repeat(1001) }, "Use 1000 characters or fewer."],
  ["whitespace-only question", { question: "   " }, "Question is required"],
  ["whitespace-only context", { context: "  \n " }, "Context is required"],
  ["whitespace-only difficulty", { difficulty: " " }, "Difficulty is required"],
];

for (const [name, change, message] of LIMIT_CASES) {
  test(`Expert answer form: ${name} is rejected with a plain message`, () => {
    const result = AnswerFormSchema.safeParse({ ...VALID_FORM, ...change });
    assert.equal(result.success, false);
    assert.deepEqual(messages(result), [message]);
  });
}

test("Expert answer form: an unknown response format is rejected", () => {
  const result = AnswerFormSchema.safeParse({ ...VALID_FORM, response_format: "essay" });
  assert.equal(result.success, false);
  if (!result.success) assert.equal(result.error.issues[0]?.path[0], "response_format");
});

test("Expert answer form: the question is trimmed before it is sent", () => {
  const result = AnswerFormSchema.safeParse({ ...VALID_FORM, question: "  Explain CAP.  " });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.question, "Explain CAP.");
});

test("Expert answer response: a saved answer without follow-ups gets an empty list and success status", () => {
  const result = AnswerResponseSchema.parse({ answer_text: "A rate limiter ...", key_concepts_covered: ["token bucket"] });
  assert.deepEqual(result.follow_up_questions, []);
  assert.equal(result.status, "success");
});

test("Model answer output: the answer text needs at least 40 characters", () => {
  const base = { key_concepts_covered: ["token bucket"], follow_up_questions: [] };
  assert.equal(answerOutput.safeParse({ ...base, answer_text: "a".repeat(39) }).success, false);
  assert.equal(answerOutput.safeParse({ ...base, answer_text: "a".repeat(40) }).success, true);
});

test("Model answer output: concepts need between 1 and 12 entries", () => {
  const base = { answer_text: "a".repeat(60), follow_up_questions: [] };
  assert.equal(answerOutput.safeParse({ ...base, key_concepts_covered: [] }).success, false);
  assert.equal(answerOutput.safeParse({ ...base, key_concepts_covered: Array(12).fill("concept") }).success, true);
  assert.equal(answerOutput.safeParse({ ...base, key_concepts_covered: Array(13).fill("concept") }).success, false);
});

test("Model answer output: follow-up questions are capped at 6 and default to an empty list", () => {
  const base = { answer_text: "a".repeat(60), key_concepts_covered: ["token bucket"] };
  const withoutFollowUps = answerOutput.parse(base);
  assert.deepEqual(withoutFollowUps.follow_up_questions, []);
  const seven = Array(7).fill("What would you change next?");
  assert.equal(answerOutput.safeParse({ ...base, follow_up_questions: seven }).success, false);
});

test("Expert answer action: an empty question is refused with a readable error and no model call", async () => {
  const input = { ...VALID_FORM, question: "   " } as AnswerFormValues;
  const result = await generateAnswerAction(input);
  assert.deepEqual(result, { ok: false, error: "Invalid answer request: Question is required" });
});

test("Expert answer action: an unknown response format is refused before any model call", async () => {
  const input = { ...VALID_FORM, response_format: "essay" } as unknown as AnswerFormValues;
  const result = await generateAnswerAction(input);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid answer request: /);
});
