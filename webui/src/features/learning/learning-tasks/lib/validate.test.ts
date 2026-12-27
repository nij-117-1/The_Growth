/**
 * Tests for the Learning Tasks input checks, which run before a request reaches the model.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/learning-tasks/lib/validate.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { clampCount, optionalLines, optionalText, requireOption, requireText } from "./validate";
import { CURRENT_LEVELS } from "./options";

test("requireText trims a valid value", () => {
  assert.equal(requireText("  FastAPI  ", "Subject", 200), "FastAPI");
});

test("requireText rejects an empty value and a value over the limit", () => {
  assert.throws(() => requireText("   ", "Goal", 500), /Goal is required\./);
  assert.throws(() => requireText("x".repeat(501), "Goal", 500), /Goal must be 500 characters or fewer\./);
});

test("optionalText returns undefined for blank input and rejects overlong input", () => {
  assert.equal(optionalText("   ", "Instructions", 1000), undefined);
  assert.equal(optionalText(" focus on backend ", "Instructions", 1000), "focus on backend");
  assert.throws(() => optionalText("x".repeat(1001), "Instructions", 1000), /Instructions must be 1000 characters or fewer\./);
});

test("optionalLines drops blank lines and returns undefined when nothing is left", () => {
  assert.equal(optionalLines("  \n  ", "Tasks already on the list", 2000), undefined);
  assert.equal(optionalLines("Write tests\n\n  Ship it  \n", "Tasks already on the list", 2000), "Write tests\nShip it");
});

test("requireOption accepts a listed level and rejects anything else", () => {
  assert.equal(requireOption("Intermediate", CURRENT_LEVELS, "Current level"), "Intermediate");
  assert.throws(() => requireOption("Guru", CURRENT_LEVELS, "Current level"), /Current level must be one of:/);
});

test("clampCount keeps the count inside the range and handles non-numbers", () => {
  assert.equal(clampCount(0, 1, 10), 1);
  assert.equal(clampCount(42, 1, 10), 10);
  assert.equal(clampCount(3.6, 1, 10), 4);
  assert.equal(clampCount(Number.NaN, 1, 10), 1);
});
