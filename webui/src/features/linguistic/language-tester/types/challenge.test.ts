import { test } from "node:test";
import assert from "node:assert/strict";
import { ATTEMPT_MAX, ChallengeFeedbackSchema, ChallengeFormSchema, ChallengeResultSchema } from "./index";

const form = {
  level: "B1",
  scenario: "At the pharmacy",
  user_persona: "A nurse",
  direction: "translate_to_native",
  custom_instructions: "",
};

const savedResult = {
  test_type: "translate_to_target",
  source_text: "Je voudrais un café.",
  correct_reference: "I would like a coffee.",
};

test("challenge form accepts a valid form and fills the defaults", () => {
  assert.deepEqual(ChallengeFormSchema.parse(form), form);
  const minimal = ChallengeFormSchema.parse({ scenario: "Shopping", user_persona: "A student" });
  assert.deepEqual(minimal, { level: "B1", scenario: "Shopping", user_persona: "A student", direction: "random", custom_instructions: "" });
});

test("challenge form trims text and rejects empty or unknown values", () => {
  assert.equal(ChallengeFormSchema.parse({ ...form, scenario: "  Shopping  " }).scenario, "Shopping");
  const invalid: [string, unknown][] = [
    ["blank scenario", { ...form, scenario: "   " }],
    ["blank persona", { ...form, user_persona: "" }],
    ["unknown level", { ...form, level: "D1" }],
    ["unknown direction", { ...form, direction: "backwards" }],
    ["scenario over 500 characters", { ...form, scenario: "s".repeat(501) }],
    ["persona over 500 characters", { ...form, user_persona: "p".repeat(501) }],
  ];
  for (const [name, value] of invalid) {
    assert.equal(ChallengeFormSchema.safeParse(value).success, false, name);
  }
});

test("feedback verdict is only correct, close, or incorrect", () => {
  const base = { feedback: "Good.", corrected_version: null, improvement_tip: null };
  for (const verdict of ["correct", "close", "incorrect"]) {
    assert.equal(ChallengeFeedbackSchema.safeParse({ ...base, verdict }).success, true, verdict);
  }
  assert.equal(ChallengeFeedbackSchema.safeParse({ ...base, verdict: "perfect" }).success, false);
});

test("saved result needs a source text and fills the optional fields", () => {
  const parsed = ChallengeResultSchema.parse(savedResult);
  assert.equal(parsed.challenge_instruction, "");
  assert.equal(parsed.correct_reference, "I would like a coffee.");
  assert.deepEqual(parsed.vocabulary_highlights, []);
  assert.equal(parsed.cultural_tip, null);
  assert.equal(parsed.progress, undefined);
  assert.equal(ChallengeResultSchema.safeParse({ ...savedResult, source_text: "" }).success, false);
});

test("a damaged progress block is dropped so the draft still loads", () => {
  const damaged = [
    { attempt: 42, revealed: false },
    { attempt: "ok", revealed: "yes" },
    "not an object",
  ];
  for (const progress of damaged) {
    const parsed = ChallengeResultSchema.parse({ ...savedResult, progress });
    assert.equal(parsed.progress, undefined, JSON.stringify(progress));
    assert.equal(parsed.source_text, savedResult.source_text);
  }
});

test("a valid progress block keeps the attempt, the reveal state, and the checked attempt", () => {
  const progress = {
    attempt: "Où est la gare ?",
    revealed: true,
    feedback: { feedback: "Right.", corrected_version: null, improvement_tip: null, verdict: "correct" },
    checkedAttempt: "Où est la gare ?",
  };
  assert.deepEqual(ChallengeResultSchema.parse({ ...savedResult, progress }).progress, progress);
});

test("attempt limit matches the value the server accepts", () => {
  assert.equal(ATTEMPT_MAX, 2000);
});
