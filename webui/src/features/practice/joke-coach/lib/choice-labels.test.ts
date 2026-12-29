/**
 * Tests for the choice resolver and the label helper. Pure. Run with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/joke-coach/lib/choice-labels.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { RANDOM_CHOICE, choiceText } from "./choice";
import { humanize } from "./labels";

const NOTE = "Random: choose for yourself.";

test("choiceText: a custom value is used as typed, trimmed", () => {
  assert.equal(choiceText("  work life  ", NOTE), "work life");
  assert.equal(choiceText("Penguins", NOTE), "Penguins");
});

test("choiceText: random, empty, blank and missing values all give the note", () => {
  const cases: (string | null | undefined)[] = [RANDOM_CHOICE, "", "   ", "\n\t", null, undefined];
  for (const value of cases) {
    assert.equal(choiceText(value, NOTE), NOTE, `value ${JSON.stringify(value)}`);
  }
});

test("choiceText: only the exact word random means random, not a similar word", () => {
  assert.equal(choiceText("Random", NOTE), "Random");
  assert.equal(choiceText("random ", NOTE), NOTE);
});

test("humanize: hyphenated enum values become sentence case", () => {
  const cases: [string, string][] = [
    ["all-ages", "All ages"],
    ["huge-laugh", "Huge laugh"],
    ["dad-joke", "Dad joke"],
    ["teen", "Teen"],
    ["polite-smile", "Polite smile"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(humanize(input), expected);
  }
});

test("humanize: an empty string stays empty, and a bare hyphen does not crash", () => {
  assert.equal(humanize(""), "");
  assert.equal(humanize("-"), "");
});
