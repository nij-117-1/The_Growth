import { test } from "node:test";
import assert from "node:assert/strict";
import { countUnderstood, markUnderstood } from "./understood";
import { TutorResponseListSchema, type TutorResponse } from "../types";

const base: TutorResponse = {
  adapted_explanation: "Water boils when its vapour pressure matches the air pressure.",
  concept_analogy: "",
  tutor_feedback: "Would it boil hotter on a mountain?",
};

test("markUnderstood sets understood_at on only the chosen version", () => {
  const versions = [base, { ...base, tutor_feedback: "Second" }];
  const next = markUnderstood(versions, 1, "2026-12-30T10:00:00.000Z");
  assert.equal(next[0].understood_at, undefined);
  assert.equal(next[1].understood_at, "2026-12-30T10:00:00.000Z");
  assert.equal(next[1].tutor_feedback, "Second");
});

test("markUnderstood does not change the input list", () => {
  const versions = [base];
  markUnderstood(versions, 0, "2026-12-30T10:00:00.000Z");
  assert.equal(versions[0].understood_at, undefined);
});

test("markUnderstood ignores an index outside the list", () => {
  const versions = [base];
  assert.equal(markUnderstood(versions, -1, "x"), versions);
  assert.equal(markUnderstood(versions, 1, "x"), versions);
});

test("countUnderstood counts only marked versions", () => {
  const versions = markUnderstood([base, base, base], 0, "t");
  assert.equal(countUnderstood(versions), 1);
  assert.equal(countUnderstood([base]), 0);
});

test("saved versions without understood_at still load", () => {
  const parsed = TutorResponseListSchema.safeParse([base]);
  assert.equal(parsed.success, true);
});
