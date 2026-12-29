/**
 * Tests for the Confidence Builder choices: focus labels, the Random focus, and the rating scale.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { focusChoices, focusLabelOf, focusOptions, pickRandomFocus, RANDOM_FOCUS, ratingOptions } from "./options";

test("focusLabelOf gives the label for a preset and the user's own text for a custom area", () => {
  assert.equal(focusLabelOf("speak-up"), "Speaking up");
  assert.equal(focusLabelOf("say-no"), "Saying no");
  assert.equal(focusLabelOf("Leading a stand-up"), "Leading a stand-up");
});

test("pickRandomFocus always returns one of the preset areas, never the Random sentinel", () => {
  const presets = new Set(focusOptions.map((option) => option.value));
  for (let run = 0; run < 200; run += 1) {
    const picked = pickRandomFocus();
    assert.ok(presets.has(picked), picked);
    assert.notEqual(picked, RANDOM_FOCUS);
  }
});

test("the Random choice is listed first and is not one of the presets", () => {
  assert.equal(focusChoices[0].value, RANDOM_FOCUS);
  assert.equal(focusOptions.some((option) => option.value === RANDOM_FOCUS), false);
});

test("the rating scale runs from 1 to 5 in order", () => {
  assert.deepEqual(ratingOptions.map((option) => option.value), [1, 2, 3, 4, 5]);
});
