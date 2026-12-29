/**
 * Tests for the Joke Coach input schemas: required text, length limits and defaults. Pure. Run with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/joke-coach/types/schemas.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GenerateJokeFormSchema,
  PracticeCoachRequestSchema,
  PracticeEvaluateRequestSchema,
  SaveJokeInputSchema,
  WorkshopFormSchema,
} from "../types";

test("workshop: a joke is required and is trimmed", () => {
  const ok = WorkshopFormSchema.parse({ joke: "  Why did the cat sit down?  " });
  assert.equal(ok.joke, "Why did the cat sit down?");
  const blank = WorkshopFormSchema.safeParse({ joke: "   " });
  assert.equal(blank.success, false);
  if (!blank.success) assert.equal(blank.error.issues[0]?.message, "Type or paste your joke first");
});

test("workshop: the joke limit is 5000 characters, inclusive", () => {
  assert.equal(WorkshopFormSchema.safeParse({ joke: "a".repeat(5000) }).success, true);
  const over = WorkshopFormSchema.safeParse({ joke: "a".repeat(5001) });
  assert.equal(over.success, false);
});

test("workshop: missing choice fields default to random", () => {
  const parsed = WorkshopFormSchema.parse({ joke: "A joke" });
  assert.deepEqual(
    [parsed.audience, parsed.venue_type, parsed.improvement_goal, parsed.topic, parsed.joke_style],
    ["random", "random", "random", "random", "random"],
  );
});

test("custom choice: values over 100 characters are rejected", () => {
  assert.equal(GenerateJokeFormSchema.safeParse({ topic: "x".repeat(100) }).success, true);
  assert.equal(GenerateJokeFormSchema.safeParse({ topic: "x".repeat(101) }).success, false);
});

test("generate: empty form gives random for every field", () => {
  assert.deepEqual(GenerateJokeFormSchema.parse({}), { topic: "random", joke_style: "random", audience: "random" });
});

test("practice request: a session goal is required, and follow_up is optional", () => {
  const base = { session_goal: "Get comfortable with pauses" };
  assert.equal(PracticeCoachRequestSchema.safeParse({ session_goal: "   " }).success, false);
  assert.equal(PracticeCoachRequestSchema.safeParse(base).success, true);
});

test("practice request: follow_up score must be a whole number from 0 to 10", () => {
  const withScore = (score: number) => ({
    session_goal: "Timing",
    follow_up: { drill_prompt: "d", attempt: "a", score, gaps: [], next_focus: "" },
  });
  assert.equal(PracticeCoachRequestSchema.safeParse(withScore(0)).success, true);
  assert.equal(PracticeCoachRequestSchema.safeParse(withScore(10)).success, true);
  assert.equal(PracticeCoachRequestSchema.safeParse(withScore(11)).success, false);
  assert.equal(PracticeCoachRequestSchema.safeParse(withScore(-1)).success, false);
  assert.equal(PracticeCoachRequestSchema.safeParse(withScore(6.5)).success, false);
});

test("practice evaluate: an empty attempt is rejected with a clear message", () => {
  const request = {
    exercise_type: "Pause",
    exercise_instructions: "Say it slowly",
    drill_prompt: "Tell the cat joke",
    success_criteria: ["Clear pause"],
    skill_level: "random",
    practice_focus: "random",
    attempt: "  ",
  };
  const result = PracticeEvaluateRequestSchema.safeParse(request);
  assert.equal(result.success, false);
  if (!result.success) assert.equal(result.error.issues[0]?.message, "Write your attempt before submitting");
  assert.equal(PracticeEvaluateRequestSchema.safeParse({ ...request, attempt: "My attempt" }).success, true);
});

test("save input: source must be one of the three known values", () => {
  const base = { setup: "", punchline: "", joke: "Joke text" };
  for (const source of ["generate", "rewrite", "own"]) {
    assert.equal(SaveJokeInputSchema.safeParse({ ...base, source }).success, true, source);
  }
  for (const source of ["import", "", "OWN"]) {
    assert.equal(SaveJokeInputSchema.safeParse({ ...base, source }).success, false, source);
  }
});

test("save input: nothing to save is rejected, and unknown keys such as owner are stripped", () => {
  const empty = SaveJokeInputSchema.safeParse({ source: "own", setup: "", punchline: "", joke: "   " });
  assert.equal(empty.success, false);
  const parsed = SaveJokeInputSchema.parse({
    source: "own",
    setup: "",
    punchline: "",
    joke: "Joke",
    owner: "someone-else",
    masterSubjectId: "forged",
  });
  assert.equal("owner" in parsed, false);
  assert.equal("masterSubjectId" in parsed, false);
});
