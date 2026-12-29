// Checks the riddle form and API schemas: defaults, trimming, length limits, and the "random" sentinel.
import test from "node:test";
import assert from "node:assert/strict";
import {
  RANDOM_CHOICE,
  RiddleEvaluationRequestSchema,
  RiddleFormSchema,
  RiddleHintRequestSchema,
  RiddleRequestSchema,
  RiddleResponseSchema,
} from "./index";

test("RiddleFormSchema: an empty form falls back to random choices and no topic", () => {
  const parsed = RiddleFormSchema.parse({});
  assert.deepEqual(parsed, {
    field_of_interest: "",
    riddle_type: RANDOM_CHOICE,
    target_domain: RANDOM_CHOICE,
    difficulty_level: RANDOM_CHOICE,
  });
});

test("RiddleFormSchema: trims the topic and a typed custom riddle type", () => {
  const parsed = RiddleFormSchema.parse({
    field_of_interest: "  kitchens  ",
    riddle_type: "  haiku riddle  ",
    target_domain: "verbal",
    difficulty_level: "expert",
  });
  assert.equal(parsed.field_of_interest, "kitchens");
  assert.equal(parsed.riddle_type, "haiku riddle");
});

const invalidForms: Array<[string, Record<string, unknown>]> = [
  ["blank riddle type (whitespace only)", { riddle_type: "   " }],
  ["riddle type over 100 characters", { riddle_type: "x".repeat(101) }],
  ["blank cognitive domain", { target_domain: "" }],
  ["cognitive domain over 100 characters", { target_domain: "y".repeat(101) }],
  ["topic over 200 characters", { field_of_interest: "z".repeat(201) }],
  ["unknown difficulty", { difficulty_level: "impossible" }],
];

for (const [name, input] of invalidForms) {
  test(`RiddleFormSchema rejects ${name}`, () => {
    assert.equal(RiddleFormSchema.safeParse(input).success, false);
  });
}

test("RiddleFormSchema accepts a riddle type exactly 100 characters long", () => {
  assert.equal(RiddleFormSchema.safeParse({ riddle_type: "x".repeat(100) }).success, true);
});

test("RiddleRequestSchema: the server payload needs a concrete difficulty, not 'random'", () => {
  const base = {
    field_of_interest: "",
    riddle_type: "wordplay",
    target_domain: "verbal",
    difficulty_level: "novice",
  };
  assert.equal(RiddleRequestSchema.safeParse(base).success, true);
  assert.equal(RiddleRequestSchema.safeParse({ ...base, difficulty_level: RANDOM_CHOICE }).success, false);
  assert.equal(RiddleRequestSchema.safeParse({ ...base, riddle_type: "" }).success, false);
});

test("RiddleResponseSchema: status defaults to success when the server omits it", () => {
  const parsed = RiddleResponseSchema.parse({ riddle_text: "r", solution: "s", cognitive_trigger: "t" });
  assert.equal(parsed.status, "success");
});

test("RiddleResponseSchema rejects an unknown difficulty from the server", () => {
  const result = RiddleResponseSchema.safeParse({
    riddle_text: "r",
    solution: "s",
    cognitive_trigger: "t",
    difficulty_level: "legendary",
  });
  assert.equal(result.success, false);
});

test("RiddleEvaluationRequestSchema rejects an empty answer", () => {
  const result = RiddleEvaluationRequestSchema.safeParse({ riddle_text: "r", solution: "s", user_answer: "" });
  assert.equal(result.success, false);
});

test("RiddleHintRequestSchema accepts an empty hint list for the first hint", () => {
  const result = RiddleHintRequestSchema.safeParse({
    riddle_context: "r",
    riddle_type: "classic riddle",
    official_solution: "s",
    previous_hints: [],
  });
  assert.equal(result.success, true);
});

test("RiddleHintRequestSchema rejects a hint list that is not an array", () => {
  const result = RiddleHintRequestSchema.safeParse({
    riddle_context: "r",
    riddle_type: "classic riddle",
    official_solution: "s",
    previous_hints: "one hint",
  });
  assert.equal(result.success, false);
});
