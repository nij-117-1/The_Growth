import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SentenceFormSchema,
  SentenceHistoryEntrySchema,
  SentenceResponseSchema,
  SentenceRunSchema,
} from "./index";

test("happy path: a form with only a target language gets the defaults", () => {
  const parsed = SentenceFormSchema.parse({ target_language: "Japanese" });
  assert.deepEqual(parsed, {
    target_language: "Japanese",
    native_language: "English",
    context_setting: "random",
    complexity_level: "random",
  });
});

test("boundary: Random and each preset are accepted for the context and level", () => {
  for (const context_setting of ["random", "business", "travel"]) {
    assert.equal(SentenceFormSchema.safeParse({ target_language: "French", context_setting }).success, true);
  }
  for (const complexity_level of ["random", "beginner", "native-level"]) {
    assert.equal(SentenceFormSchema.safeParse({ target_language: "French", complexity_level }).success, true);
  }
});

test("invalid input: a bad form value is rejected with a message", () => {
  const cases: Array<[string, Record<string, unknown>]> = [
    ["blank target language", { target_language: "   " }],
    ["missing target language", {}],
    ["unknown context", { target_language: "French", context_setting: "sports" }],
    ["unknown level", { target_language: "French", complexity_level: "expert" }],
    ["target language too long", { target_language: "x".repeat(101) }],
  ];
  for (const [name, input] of cases) {
    assert.equal(SentenceFormSchema.safeParse(input).success, false, name);
  }
});

test("run schema: accepts a learner date in YYYY-MM-DD and rejects other shapes", () => {
  const base = { target_language: "French" };
  assert.equal(SentenceRunSchema.safeParse({ ...base, today: "2026-12-29" }).success, true);
  assert.equal(SentenceRunSchema.safeParse(base).success, true, "date is optional");
  for (const today of ["29/12/2026", "2026-12-9", "2026-12-29T10:00"]) {
    assert.equal(SentenceRunSchema.safeParse({ ...base, today }).success, false, today);
  }
});

test("compatibility: a variation stored as a bare string becomes a sentence with no meaning", () => {
  const parsed = SentenceResponseSchema.parse({
    target_sentence: "Hola.",
    substitution_options: ["Buenos días.", { sentence: "Adiós.", meaning: "Goodbye." }],
  });
  assert.deepEqual(parsed.substitution_options, [
    { sentence: "Buenos días.", meaning: "" },
    { sentence: "Adiós.", meaning: "Goodbye." },
  ]);
});

test("compatibility: an older stored sentence without the new fields still parses", () => {
  const parsed = SentenceResponseSchema.parse({ target_sentence: "Hola." });
  assert.equal(parsed.date, "");
  assert.equal(parsed.context_setting, "");
  assert.equal(parsed.complexity_level, "");
  assert.deepEqual(parsed.substitution_options, []);
});

test("error path: a stored sentence without its target sentence is rejected", () => {
  assert.equal(SentenceResponseSchema.safeParse({ pronunciation: "x" }).success, false);
});

test("history entries need a key and a valid result", () => {
  const result = { target_sentence: "Hola." };
  assert.equal(SentenceHistoryEntrySchema.safeParse({ key: "2026-12-29|es", result }).success, true);
  assert.equal(SentenceHistoryEntrySchema.safeParse({ result }).success, false, "no key");
  assert.equal(SentenceHistoryEntrySchema.safeParse({ key: "k", result: {} }).success, false, "no sentence");
});
