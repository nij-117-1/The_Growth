import assert from "node:assert/strict";
import { test } from "node:test";
import { PRACTICE_MAX, PracticeFeedbackSchema, PracticeSchema, WotdFormSchema, WotdResponseSchema } from "./index";

test("the form takes a language and fills in the defaults", () => {
  const parsed = WotdFormSchema.parse({ target_language: "  Japanese  " });
  assert.deepEqual(parsed, {
    target_language: "Japanese",
    native_language: "English",
    proficiency: "random",
    theme: "General",
    custom_instructions: "",
  });
});

test("the form rejects missing or over-long values with a readable message", () => {
  const cases: [Record<string, unknown>, string][] = [
    [{ target_language: "   " }, "Target language is required"],
    [{ target_language: "Japanese", native_language: "" }, "Native language is required"],
    [{ target_language: "Japanese", theme: "" }, "Theme is required"],
    [{ target_language: "Japanese", theme: "x".repeat(201) }, ""],
    [{ target_language: "Japanese", custom_instructions: "x".repeat(1001) }, ""],
    [{ target_language: "Japanese", proficiency: "legendary" }, ""],
  ];
  for (const [input, message] of cases) {
    const result = WotdFormSchema.safeParse(input);
    assert.equal(result.success, false, JSON.stringify(input));
    if (!result.success && message) {
      assert.ok(result.error.issues.some((issue) => issue.message === message), `expected "${message}"`);
    }
  }
});

test("the form accepts every style, Random, and only a real calendar-shaped date", () => {
  for (const proficiency of ["basic", "academic", "poetic", "slang", "random"]) {
    assert.equal(WotdFormSchema.safeParse({ target_language: "Japanese", proficiency }).success, true, proficiency);
  }
  const dates: [string, boolean][] = [
    ["2026-03-04", true],
    ["2026-3-4", false],
    ["04-03-2026", false],
    ["2026-03-04T10:00", false],
  ];
  for (const [today, ok] of dates) {
    assert.equal(WotdFormSchema.safeParse({ target_language: "Japanese", today }).success, ok, today);
  }
});

test("a practice sentence must be written and fit the limit", () => {
  assert.equal(PracticeSchema.parse({ word: "木漏れ日", sentence: "  公園で使った。  " }).sentence, "公園で使った。");

  const blank = PracticeSchema.safeParse({ word: "木漏れ日", sentence: "   " });
  assert.equal(blank.success, false);
  if (!blank.success) assert.equal(blank.error.issues[0].message, "Write a sentence first.");

  const long = PracticeSchema.safeParse({ word: "木漏れ日", sentence: "a".repeat(PRACTICE_MAX + 1) });
  assert.equal(long.success, false);
  if (!long.success) assert.equal(long.error.issues[0].message, `Keep it to ${PRACTICE_MAX} characters or fewer.`);

  assert.equal(PracticeSchema.safeParse({ word: "木漏れ日", sentence: "a".repeat(PRACTICE_MAX) }).success, true);
  assert.equal(PracticeSchema.safeParse({ word: "   ", sentence: "Hello." }).success, false);
});

test("a saved word fills in missing text fields and rejects damaged ones", () => {
  const parsed = WotdResponseSchema.parse({ word: "木漏れ日" });
  assert.equal(parsed.native_translation, "");
  assert.deepEqual(parsed.synonym_web, []);
  assert.equal(parsed.date, undefined);

  const damaged: [unknown, string][] = [
    [{ word: 42 }, "a number for the word"],
    [{ word: "木漏れ日", synonym_web: "木陰" }, "a string for the synonyms"],
    [{ word: "木漏れ日", primary_definition: null }, "null for the definition"],
    [null, "no object at all"],
  ];
  for (const [input, label] of damaged) {
    assert.equal(WotdResponseSchema.safeParse(input).success, false, label);
  }
});

test("the practice feedback verdict is one of three values", () => {
  for (const verdict of ["correct", "almost", "try_again"]) {
    assert.equal(PracticeFeedbackSchema.safeParse({ feedback: "Good.", corrected_sentence: "Good.", verdict }).success, true);
  }
  assert.equal(PracticeFeedbackSchema.safeParse({ feedback: "Good.", corrected_sentence: "Good.", verdict: "perfect" }).success, false);
});
