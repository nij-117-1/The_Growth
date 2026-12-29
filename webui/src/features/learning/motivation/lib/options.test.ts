// src/features/learning/motivation/lib/options.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { RANDOM_CHOICE, choiceText, randomOption, resolveChoice } from "@/lib/random-choice";
import { moodOptions, quoteTypeOptions, seedTopicOptions } from "./options";

/** Runs fn with Math.random fixed to a value, then restores it. */
function withRandom<T>(value: number, fn: () => T): T {
  const original = Math.random;
  Math.random = () => value;
  try {
    return fn();
  } finally {
    Math.random = original;
  }
}

test("quote style options: Random first, then the four styles", () => {
  assert.equal(quoteTypeOptions[0].value, RANDOM_CHOICE);
  assert.deepEqual(
    quoteTypeOptions.slice(1).map((option) => option.value),
    ["stoic", "modern", "poetic", "tough-love"],
  );
});

test("seed topic options: Random first, then ten presets whose label is the value", () => {
  assert.equal(seedTopicOptions[0].value, RANDOM_CHOICE);
  assert.equal(seedTopicOptions.length, 11);
  for (const option of seedTopicOptions.slice(1)) assert.equal(option.label, option.value);
});

test("mood options: presets only, with no Random choice", () => {
  assert.equal(moodOptions.length, 7);
  assert.ok(moodOptions.every((option) => option.value !== RANDOM_CHOICE));
});

test("resolveChoice: Random becomes a real preset, chosen from the first and last options (boundary)", () => {
  assert.equal(withRandom(0, () => resolveChoice(RANDOM_CHOICE, quoteTypeOptions)), "stoic");
  assert.equal(withRandom(0.999999, () => resolveChoice(RANDOM_CHOICE, quoteTypeOptions)), "tough-love");
});

test("resolveChoice: a value that is not Random is returned unchanged, including a custom style", () => {
  assert.equal(resolveChoice("poetic", quoteTypeOptions), "poetic");
  assert.equal(resolveChoice("Pirate speak", quoteTypeOptions), "Pirate speak");
});

test("resolveChoice: Random with no presets stays Random rather than returning nothing", () => {
  assert.equal(resolveChoice(RANDOM_CHOICE, [randomOption]), RANDOM_CHOICE);
});

test("choiceText: blank, missing or Random input gives the note, anything typed is trimmed", () => {
  const note = "the AI picks";
  assert.equal(choiceText(undefined, note), note);
  assert.equal(choiceText(null, note), note);
  assert.equal(choiceText("   ", note), note);
  assert.equal(choiceText(RANDOM_CHOICE, note), note);
  assert.equal(choiceText("  Courage ", note), "Courage");
});
