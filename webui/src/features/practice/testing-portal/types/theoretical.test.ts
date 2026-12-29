/**
 * Tests for the Theoretical Questions form and response schemas.
 * Run with: node /tmp/opencode/run-test.cjs src/features/practice/testing-portal/types/theoretical.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TheoreticalFormSchema,
  TheoreticalItemSchema,
  TheoreticalResponseSchema,
} from "./index";

const VALID = {
  topic: "  Microservices  ",
  question_type: "architectural",
  num_questions: 2,
  difficulty_level: "advanced",
  context_setting: "High-Tech Enterprise Interview",
  source_context: "",
  custom_instructions: "",
  past_questions: "",
};

test("happy path: a complete request passes and the topic is trimmed", () => {
  const result = TheoreticalFormSchema.safeParse(VALID);
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.topic, "Microservices");
});

test("defaults fill in the optional fields when they are missing", () => {
  const result = TheoreticalFormSchema.parse({ topic: "Caching", context_setting: "Course" });
  assert.deepEqual(
    {
      question_type: result.question_type,
      num_questions: result.num_questions,
      difficulty_level: result.difficulty_level,
      source_context: result.source_context,
      custom_instructions: result.custom_instructions,
      past_questions: result.past_questions,
    },
    {
      question_type: "architectural",
      num_questions: 2,
      difficulty_level: "advanced",
      source_context: "",
      custom_instructions: "",
      past_questions: "",
    },
  );
});

test("the question count accepts every value on the slider (1 to 5)", () => {
  for (const num_questions of [1, 2, 3, 4, 5]) {
    assert.equal(TheoreticalFormSchema.safeParse({ ...VALID, num_questions }).success, true, `count ${num_questions}`);
  }
});

const invalidCases: [string, Partial<typeof VALID>, string][] = [
  ["empty topic", { topic: "" }, "Topic is required"],
  ["whitespace-only topic", { topic: "   " }, "Topic is required"],
  ["topic over 200 characters", { topic: "a".repeat(201) }, "Use 200 characters or fewer."],
  ["zero questions", { num_questions: 0 }, "Too small: expected number to be >=1"],
  ["six questions (over the slider max)", { num_questions: 6 }, "Too big: expected number to be <=5"],
  ["fractional question count", { num_questions: 2.5 }, "Invalid input: expected int, received number"],
  ["empty question type", { question_type: "  " }, "Question type is required"],
  ["empty difficulty", { difficulty_level: "" }, "Difficulty level is required"],
  ["empty context setting", { context_setting: " " }, "Context setting is required"],
  ["source context over 5000 characters", { source_context: "x".repeat(5001) }, "Use 5000 characters or fewer."],
  ["custom instructions over 1000 characters", { custom_instructions: "x".repeat(1001) }, "Use 1000 characters or fewer."],
  ["past questions over 5000 characters", { past_questions: "x".repeat(5001) }, "Use 5000 characters or fewer."],
];

for (const [name, override, message] of invalidCases) {
  test(`invalid input is rejected with a plain message: ${name}`, () => {
    const result = TheoreticalFormSchema.safeParse({ ...VALID, ...override });
    assert.equal(result.success, false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      assert.ok(messages.includes(message), `expected "${message}" in ${JSON.stringify(messages)}`);
    }
  });
}

test("a question item needs its text, focus area and criteria", () => {
  const item = {
    question_text: "How would you split a monolith into services?",
    focus_area: "Service boundaries",
    evaluation_criteria: "- Names the bounded contexts\n- Explains data ownership",
  };
  assert.equal(TheoreticalItemSchema.safeParse(item).success, true);
  assert.equal(TheoreticalItemSchema.safeParse({ ...item, focus_area: undefined }).success, false);
  assert.equal(TheoreticalItemSchema.safeParse({ question_text: "" }).success, false);
});

test("an empty response (no questions yet) is a valid shape with a success status", () => {
  const parsed = TheoreticalResponseSchema.parse({ questions: [] });
  assert.deepEqual(parsed, { questions: [], status: "success" });
});
