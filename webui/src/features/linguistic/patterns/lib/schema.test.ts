import { test } from "node:test";
import assert from "node:assert/strict";
import { CheckInputSchema, PatternFormSchema, PatternResultSchema, TOPIC_MAX, patternOutputSchema } from "./schema";

const drill = (word: string) => ({
  cue: `Ask for ${word}.`,
  word,
  word_reading: "",
  word_meaning: word,
  answers: [`${word}をください`],
  reading: "",
});

const pattern = {
  pattern: "___をください",
  pattern_reading: "",
  meaning: "Please give me ___",
  explanation: "Use it to ask for something politely.",
  examples: [
    { sentence: "水をください", reading: "", translation: "Water, please" },
    { sentence: "切符をください", reading: "", translation: "A ticket, please" },
  ],
  drills: [drill("水"), drill("コーヒー"), drill("切符")],
};

test("trims the topic and allows it to be empty", () => {
  assert.equal(PatternFormSchema.parse({ topic: "  coffee  " }).topic, "coffee");
  assert.equal(PatternFormSchema.parse({ topic: "" }).topic, "");
});

test("limits the topic to TOPIC_MAX characters", () => {
  assert.ok(PatternFormSchema.safeParse({ topic: "a".repeat(TOPIC_MAX) }).success);
  assert.ok(!PatternFormSchema.safeParse({ topic: "a".repeat(TOPIC_MAX + 1) }).success);
});

test("requires a non-empty check input within the length limits", () => {
  const valid = { pattern: "___をください", cue: "Ask for water.", expected: "水をください", typed: "水をください" };
  assert.ok(CheckInputSchema.safeParse(valid).success);
  for (const field of ["pattern", "cue", "expected", "typed"] as const) {
    assert.ok(!CheckInputSchema.safeParse({ ...valid, [field]: "   " }).success, `${field} blank`);
  }
  assert.ok(!CheckInputSchema.safeParse({ ...valid, typed: "x".repeat(501) }).success);
});

test("accepts a model result with the minimum examples and drills", () => {
  assert.ok(patternOutputSchema.safeParse(pattern).success);
  assert.ok(PatternResultSchema.safeParse({ ...pattern, target_language: "Japanese" }).success);
});

test("rejects too few examples or drills", () => {
  assert.ok(!patternOutputSchema.safeParse({ ...pattern, examples: pattern.examples.slice(0, 1) }).success);
  assert.ok(!patternOutputSchema.safeParse({ ...pattern, drills: pattern.drills.slice(0, 2) }).success);
});

test("rejects a drill with no accepted answer or an empty cue", () => {
  assert.ok(!patternOutputSchema.safeParse({ ...pattern, drills: [drill("水"), drill("茶"), { ...drill("切符"), answers: [] }] }).success);
  assert.ok(!patternOutputSchema.safeParse({ ...pattern, drills: [drill("水"), drill("茶"), { ...drill("切符"), cue: "" }] }).success);
});

test("rejects an empty pattern and a result without a target language", () => {
  assert.ok(!patternOutputSchema.safeParse({ ...pattern, pattern: "" }).success);
  assert.ok(!PatternResultSchema.safeParse(pattern).success);
});
