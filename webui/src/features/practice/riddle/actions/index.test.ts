// Checks the Riddle Server Actions on their input-validation paths. These return before any model call,
// so no network, key, or user session is needed. The model paths are not covered here.
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateRiddleAction, generateRiddleAction, riddleHintAction } from "./index";

const validForm = {
  field_of_interest: "",
  riddle_type: "classic riddle",
  target_domain: "verbal",
  difficulty_level: "novice" as const,
};

test("generateRiddleAction: a blank riddle type is rejected before any model call", async () => {
  const result = await generateRiddleAction({ ...validForm, riddle_type: "   " });
  assert.deepEqual(result, { ok: false, error: "Invalid riddle request" });
});

test("generateRiddleAction: an unknown difficulty is rejected before any model call", async () => {
  const result = await generateRiddleAction({ ...validForm, difficulty_level: "legendary" as never });
  assert.deepEqual(result, { ok: false, error: "Invalid riddle request" });
});

test("evaluateRiddleAction: an empty answer is rejected before any model call", async () => {
  const result = await evaluateRiddleAction({ riddle_text: "r", solution: "s", user_answer: "" });
  assert.deepEqual(result, { ok: false, error: "Invalid riddle answer" });
});

test("evaluateRiddleAction: a missing riddle is rejected before any model call", async () => {
  const result = await evaluateRiddleAction({ riddle_text: "", solution: "s", user_answer: "a" });
  assert.deepEqual(result, { ok: false, error: "Invalid riddle answer" });
});

test("riddleHintAction: a hint request with no riddle is rejected before any model call", async () => {
  const result = await riddleHintAction({
    riddle_context: "",
    riddle_type: "classic riddle",
    official_solution: "s",
    previous_hints: [],
  });
  assert.deepEqual(result, { ok: false, error: "Invalid hint request" });
});
