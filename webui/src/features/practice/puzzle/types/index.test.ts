// Checks the form and request rules: defaults, trimming, limits, and "Random" handling.
import test from "node:test";
import assert from "node:assert/strict";
import {
  PuzzleEvaluationRequestSchema,
  PuzzleFormSchema,
  PuzzleHintRequestSchema,
  PuzzleRevealRequestSchema,
  RANDOM_CHOICE,
} from "./index";

test("PuzzleFormSchema: an empty object gets Random for every choice and an empty theme", () => {
  const parsed = PuzzleFormSchema.parse({});
  assert.deepEqual(parsed, {
    field_of_interest: "",
    puzzle_type: RANDOM_CHOICE,
    target_domain: RANDOM_CHOICE,
    difficulty_level: RANDOM_CHOICE,
  });
});

test("PuzzleFormSchema: text fields are trimmed", () => {
  const parsed = PuzzleFormSchema.parse({
    field_of_interest: "  lighthouses  ",
    puzzle_type: "  cipher ",
    target_domain: " spatial ",
    difficulty_level: "expert",
  });
  assert.equal(parsed.field_of_interest, "lighthouses");
  assert.equal(parsed.puzzle_type, "cipher");
  assert.equal(parsed.target_domain, "spatial");
});

test("PuzzleFormSchema: puzzle_type and target_domain reject blank text after trimming", () => {
  for (const blank of ["", "   "]) {
    assert.equal(PuzzleFormSchema.safeParse({ puzzle_type: blank }).success, false, `puzzle_type "${blank}"`);
    assert.equal(PuzzleFormSchema.safeParse({ target_domain: blank }).success, false, `target_domain "${blank}"`);
  }
});

test("PuzzleFormSchema: length limits (theme 200, type and domain 100)", () => {
  const cases: [Record<string, string>, boolean][] = [
    [{ field_of_interest: "a".repeat(200) }, true],
    [{ field_of_interest: "a".repeat(201) }, false],
    [{ puzzle_type: "a".repeat(100) }, true],
    [{ puzzle_type: "a".repeat(101) }, false],
    [{ target_domain: "a".repeat(100) }, true],
    [{ target_domain: "a".repeat(101) }, false],
  ];
  for (const [input, ok] of cases) {
    assert.equal(PuzzleFormSchema.safeParse(input).success, ok, JSON.stringify(Object.keys(input)[0]));
  }
});

test("PuzzleFormSchema: difficulty accepts each tier and Random, and rejects anything else", () => {
  for (const level of ["novice", "intermediate", "expert", "genius", RANDOM_CHOICE]) {
    assert.equal(PuzzleFormSchema.safeParse({ difficulty_level: level }).success, true, level);
  }
  for (const level of ["easy", "GENIUS", "", null]) {
    assert.equal(PuzzleFormSchema.safeParse({ difficulty_level: level }).success, false, String(level));
  }
});

test("PuzzleFormSchema: a theme is optional, so an omitted theme is accepted", () => {
  assert.equal(PuzzleFormSchema.safeParse({ puzzle_type: "riddle" }).success, true);
});

test("PuzzleEvaluationRequestSchema: an empty answer is rejected", () => {
  const base = {
    puzzle_context: "Riddle text",
    puzzle_type: "riddle",
    sealed_solution: "token",
  };
  assert.equal(PuzzleEvaluationRequestSchema.safeParse({ ...base, user_response: "" }).success, false);
  assert.equal(PuzzleEvaluationRequestSchema.safeParse({ ...base, user_response: "a clock" }).success, true);
});

test("PuzzleHintRequestSchema: previous_hints may be empty but must be an array", () => {
  const base = { puzzle_context: "Riddle text", puzzle_type: "riddle", sealed_solution: "token" };
  assert.equal(PuzzleHintRequestSchema.safeParse({ ...base, previous_hints: [] }).success, true);
  assert.equal(PuzzleHintRequestSchema.safeParse({ ...base, previous_hints: "one" }).success, false);
});

test("PuzzleRevealRequestSchema: the sealed token is required", () => {
  assert.equal(PuzzleRevealRequestSchema.safeParse({ sealed_solution: "" }).success, false);
  assert.equal(PuzzleRevealRequestSchema.safeParse({}).success, false);
});
