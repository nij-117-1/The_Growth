import { test } from "node:test";
import assert from "node:assert/strict";
import { SituationSchema } from "./situation";

const line = (text: string, meaning = `meaning of ${text}`) => ({ text, reading: "", meaning });
const lines = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => line(`${prefix}${i}`));

const valid = () => ({
  words: lines("w", 8),
  phrases: lines("p", 6),
  replies: lines("r", 4),
  signs: lines("s", 3),
  tip: "Greet the staff first.",
});

test("a complete set is accepted", () => {
  assert.equal(SituationSchema.safeParse(valid()).success, true);
});

test("group sizes are checked at both ends", () => {
  const cases: Array<[string, number, boolean]> = [
    ["words", 5, false],
    ["words", 6, true],
    ["words", 12, true],
    ["words", 13, false],
    ["phrases", 4, false],
    ["phrases", 10, true],
    ["phrases", 11, false],
    ["replies", 2, false],
    ["replies", 6, true],
    ["replies", 7, false],
    ["signs", 1, false],
    ["signs", 5, true],
    ["signs", 6, false],
  ];
  for (const [group, count, ok] of cases) {
    const data = { ...valid(), [group]: lines("x", count) };
    assert.equal(SituationSchema.safeParse(data).success, ok, `${group} with ${count} items`);
  }
});

test("empty or whitespace-only text and meaning are rejected", () => {
  const badLines = [line("   "), { ...line("ok"), meaning: "  " }, { ...line("ok"), meaning: "" }];
  for (const bad of badLines) {
    const data = { ...valid(), words: [bad, ...lines("w", 7)] };
    assert.equal(SituationSchema.safeParse(data).success, false, JSON.stringify(bad));
  }
});

test("a line longer than its limit is rejected", () => {
  const data = { ...valid(), phrases: [line("a".repeat(201)), ...lines("p", 5)] };
  assert.equal(SituationSchema.safeParse(data).success, false);
});

test("an empty reading is allowed, a missing tip is not", () => {
  assert.equal(SituationSchema.safeParse(valid()).success, true);
  const { tip: _tip, ...withoutTip } = valid();
  assert.equal(SituationSchema.safeParse(withoutTip).success, false);
});

test("a reply may carry an answer to say back, and old sets without one still load", () => {
  const withAnswer = { ...valid(), replies: [{ ...line("Bitte?"), answer: line("Ein Kaffee, bitte.", "A coffee, please.") }, ...lines("r", 3)] };
  const parsed = SituationSchema.safeParse(withAnswer);
  assert.equal(parsed.success, true);
  assert.equal(parsed.success && parsed.data.replies[0].answer?.meaning, "A coffee, please.");
  assert.equal(SituationSchema.safeParse(valid()).success, true);
});

test("an answer with empty text is rejected", () => {
  const data = { ...valid(), replies: [{ ...line("Bitte?"), answer: line("  ") }, ...lines("r", 3)] };
  assert.equal(SituationSchema.safeParse(data).success, false);
});

test("values are trimmed before the length check", () => {
  const data = { ...valid(), tip: "  Bow.  " };
  const parsed = SituationSchema.parse(data);
  assert.equal(parsed.tip, "Bow.");
});
