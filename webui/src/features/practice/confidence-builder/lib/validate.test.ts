/**
 * Tests for the Confidence Builder input checks (required text, length limits, focus, day, comfort, rating).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isComfort, isDay, isFocus, isRating, requireText, FOCUS_MAX, INSTRUCTIONS_MAX, SITUATION_MAX } from "./validate";

test("requireText trims and returns the text", () => {
  assert.equal(requireText("  team meeting  ", "Situation", SITUATION_MAX), "team meeting");
});

test("requireText rejects empty and whitespace-only text with the field label", () => {
  for (const value of ["", "   ", "\n\t"]) {
    assert.throws(() => requireText(value, "Situation", SITUATION_MAX), { message: "Situation is required." });
  }
});

test("requireText accepts text exactly at the limit and rejects one character more", () => {
  const atLimit = "a".repeat(SITUATION_MAX);
  assert.equal(requireText(atLimit, "Situation", SITUATION_MAX), atLimit);
  assert.throws(() => requireText(`${atLimit}a`, "Situation", SITUATION_MAX), {
    message: `Situation must be ${SITUATION_MAX} characters or fewer.`,
  });
});

test("requireText checks length after trimming, so spaces do not count", () => {
  const padded = `   ${"b".repeat(INSTRUCTIONS_MAX)}   `;
  assert.equal(requireText(padded, "Instructions", INSTRUCTIONS_MAX), "b".repeat(INSTRUCTIONS_MAX));
});

test("isFocus accepts preset values, custom text and the Random sentinel", () => {
  for (const value of ["speak-up", "random", "Mentoring a new colleague"]) {
    assert.equal(isFocus(value), true, value);
  }
});

test("isFocus rejects blank, over-long and non-string values", () => {
  const invalid: unknown[] = ["", "   ", "a".repeat(FOCUS_MAX + 1), null, undefined, 42, ["speak-up"]];
  for (const value of invalid) assert.equal(isFocus(value), false, String(value));
});

test("isFocus allows exactly FOCUS_MAX characters", () => {
  assert.equal(isFocus("a".repeat(FOCUS_MAX)), true);
});

test("isDay accepts real calendar days in YYYY-MM-DD form", () => {
  for (const value of ["2026-01-01", "2026-12-31", "2028-02-29"]) {
    assert.equal(isDay(value), true, value);
  }
});

test("isDay rejects malformed text and non-strings", () => {
  const invalid: unknown[] = ["", "2026-1-1", "01/02/2026", "2026-01-01T10:00", "tomorrow", 20260101, null];
  for (const value of invalid) assert.equal(isDay(value), false, String(value));
});

test("isDay rejects impossible calendar dates", () => {
  for (const value of ["2026-13-01", "2026-00-10", "2026-02-30", "2026-02-31", "2026-04-31", "2027-02-29"]) {
    assert.equal(isDay(value), false, value);
  }
});

test("isComfort accepts only low, medium and high", () => {
  for (const value of ["low", "medium", "high"]) assert.equal(isComfort(value), true, value);
  for (const value of ["LOW", "", "very high", null, 1]) assert.equal(isComfort(value), false, String(value));
});

test("isRating accepts whole numbers 1 to 5 only", () => {
  for (const value of [1, 2, 3, 4, 5]) assert.equal(isRating(value), true, String(value));
  for (const value of [0, 6, 2.5, "3", null, undefined]) assert.equal(isRating(value), false, String(value));
});
