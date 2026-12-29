import { test } from "node:test";
import assert from "node:assert/strict";
import { challengeCheckAction, challengeGenerateAction } from "./challenge";
import type { ChallengeCheckRequest, ChallengeFormValues } from "../types";

// Invalid input is rejected before the action looks up the learner's language pair or calls a model,
// so these tests need no database and no network.

const validForm: ChallengeFormValues = {
  level: "B1",
  scenario: "Asking for directions",
  user_persona: "A tourist in a hurry",
  direction: "translate_to_target",
  custom_instructions: "",
};

const validCheck: ChallengeCheckRequest = {
  direction: "translate_to_target",
  source_text: "Where is the station?",
  correct_reference: "Où est la gare ?",
  user_answer: "Où est la gare ?",
};

test("generate rejects invalid forms with the form message", async () => {
  const cases: [string, unknown][] = [
    ["empty scenario", { ...validForm, scenario: "   " }],
    ["empty persona", { ...validForm, user_persona: "" }],
    ["scenario too long", { ...validForm, scenario: "x".repeat(501) }],
    ["unknown level", { ...validForm, level: "B3" }],
    ["unknown direction", { ...validForm, direction: "guess" }],
    ["custom instructions too long", { ...validForm, custom_instructions: "x".repeat(1001) }],
    ["missing fields", {}],
    ["not an object", "hello"],
  ];
  for (const [name, input] of cases) {
    const result = await challengeGenerateAction(input as ChallengeFormValues);
    assert.deepEqual(result, { ok: false, error: "Check the form and try again." }, name);
  }
});

test("generate accepts the random direction and Random scenario past validation", async () => {
  // "random" is a valid text value, so validation passes and the action moves on to the learner's pair.
  // Here it stops at the first call that needs a session, so the result must not be a form error.
  const result = await challengeGenerateAction({ ...validForm, direction: "random", scenario: "random" });
  assert.notEqual(result.ok === false && result.error, "Check the form and try again.");
});

test("check rejects an empty, blank, or too-long attempt with the attempt message", async () => {
  const message = "Write an attempt of 2000 characters or fewer.";
  const cases: [string, Partial<ChallengeCheckRequest>][] = [
    ["empty attempt", { user_answer: "" }],
    ["blank attempt", { user_answer: "   \n  " }],
    ["attempt over 2000 characters", { user_answer: "a".repeat(2001) }],
    ["empty source text", { source_text: "  " }],
    ["source text over 1000 characters", { source_text: "a".repeat(1001) }],
    ["reference over 2000 characters", { correct_reference: "a".repeat(2001) }],
    ["unknown direction", { direction: "random" as ChallengeCheckRequest["direction"] }],
  ];
  for (const [name, change] of cases) {
    const result = await challengeCheckAction({ ...validCheck, ...change });
    assert.deepEqual(result, { ok: false, error: message }, name);
  }
});

test("check accepts an attempt of exactly 2000 characters past validation", async () => {
  const result = await challengeCheckAction({ ...validCheck, user_answer: "a".repeat(2000) });
  assert.notEqual(result.ok === false && result.error, "Write an attempt of 2000 characters or fewer.");
});
