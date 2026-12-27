import assert from "node:assert/strict";
import { test } from "node:test";
import { toAnswerCheck, toChallenge, toChallengeDraft, toChallengeResult } from "./normalise";
import { ANSWER_MAX } from "./validate";
import type { ChallengeFormValues } from "../types";

const DEFAULTS: ChallengeFormValues = {
  topic: "",
  challengeType: "solve",
  skillLevel: "beginner",
  timeMinutes: 30,
  numChallenges: 3,
  instructions: "",
};

test("a saved draft from before the skill rule loads with its form and no skill id", () => {
  const draft = toChallengeDraft(
    { form: { topic: "SQL joins", challengeType: "debug", skillLevel: "advanced", timeMinutes: 60, numChallenges: 2 } },
    DEFAULTS,
  );
  assert.equal(draft.form.topic, "SQL joins");
  assert.equal(draft.form.challengeType, "debug");
  assert.equal(draft.masterSubjectId, undefined);
  assert.equal(draft.result, null);
});

test("the skill id on a saved draft is kept", () => {
  const draft = toChallengeDraft({ masterSubjectId: "skill-1", form: {} }, DEFAULTS);
  assert.equal(draft.masterSubjectId, "skill-1");
});

test("malformed stored data falls back to the defaults (error path)", () => {
  for (const raw of [null, "not an object", 42, ["list"]]) {
    const draft = toChallengeDraft(raw, DEFAULTS);
    assert.deepEqual(draft.form, DEFAULTS);
    assert.equal(draft.result, null);
  }
});

test("unknown form values fall back to the defaults", () => {
  const draft = toChallengeDraft({ form: { challengeType: "hack", skillLevel: "god", timeMinutes: 7 } }, DEFAULTS);
  assert.equal(draft.form.challengeType, DEFAULTS.challengeType);
  assert.equal(draft.form.skillLevel, DEFAULTS.skillLevel);
  assert.equal(draft.form.timeMinutes, DEFAULTS.timeMinutes);
});

test("an answer longer than the limit is cut to the limit", () => {
  const challenge = toChallenge({ title: "t", answer: "x".repeat(ANSWER_MAX + 50) });
  assert.equal(challenge.answer.length, ANSWER_MAX);
});

test("a challenge with a missing answer gets an empty answer and no feedback", () => {
  const challenge = toChallenge({ title: "t" });
  assert.equal(challenge.answer, "");
  assert.equal(challenge.feedback, null);
  assert.equal(challenge.done, false);
});

test("a check with no criteria and no summary is treated as empty", () => {
  assert.equal(toAnswerCheck({ criteria: [], summary: "" }), null);
  assert.equal(toAnswerCheck(null), null);
});

test("a criterion whose met flag is not true counts as not met", () => {
  const check = toAnswerCheck({
    criteria: [
      { criterion: "Uses a loop", met: true, comment: "Yes" },
      { criterion: "Handles empty input", met: "yes", comment: "No" },
    ],
    passed: false,
    summary: "Close",
    nextStep: "Add the empty case",
  });
  assert.ok(check);
  assert.equal(check.criteria[0]?.met, true);
  assert.equal(check.criteria[1]?.met, false);
  assert.equal(check.passed, false);
});

test("a result with no challenges list gives an empty result (empty state)", () => {
  const result = toChallengeResult({ coachNote: "Take your time" });
  assert.deepEqual(result.challenges, []);
  assert.equal(result.coachNote, "Take your time");
});
