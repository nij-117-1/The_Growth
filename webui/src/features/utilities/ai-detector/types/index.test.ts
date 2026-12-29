import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AIDetectionResponseSchema,
  DetectFormSchema,
  HumanizeFormSchema,
  HumanizerResponseSchema,
  SHORT_TEXT_WORDS,
  countWords,
  formatDetectionFeedback,
  scoreDeltaPoints,
  type AIDetectionResponse,
} from "./index";

const detection = (ai_score: number, extra: Partial<AIDetectionResponse> = {}): AIDetectionResponse => ({
  ai_score,
  verdict: ai_score >= 0.6 ? "Likely AI" : ai_score <= 0.4 ? "Likely Human" : "Mixed",
  reason: "Uniform sentence length.",
  flagged_patterns: [],
  suggested_changes: [],
  ...extra,
});

test("countWords: counts runs of any whitespace as one separator", () => {
  const cases: Array<[string, number]> = [
    ["one two\tthree\nfour", 4],
    ["  padded   text  ", 2],
    ["single", 1],
  ];
  for (const [text, expected] of cases) {
    assert.equal(countWords(text), expected, JSON.stringify(text));
  }
});

test("countWords: empty and whitespace-only text is zero words", () => {
  for (const text of ["", "   ", "\n\t \n"]) {
    assert.equal(countWords(text), 0, JSON.stringify(text));
  }
});

test("SHORT_TEXT_WORDS is the 80-word threshold the page hint uses", () => {
  assert.equal(SHORT_TEXT_WORDS, 80);
});

test("scoreDeltaPoints: recheck minus original, in whole points", () => {
  assert.equal(scoreDeltaPoints(detection(0.8), detection(0.35)), -45);
  assert.equal(scoreDeltaPoints(detection(0.2), detection(0.7)), 50);
  assert.equal(scoreDeltaPoints(detection(0.5), detection(0.5)), 0);
});

test("scoreDeltaPoints: no delta until both scores exist", () => {
  assert.equal(scoreDeltaPoints(null, detection(0.5)), null);
  assert.equal(scoreDeltaPoints(detection(0.5), null), null);
  assert.equal(scoreDeltaPoints(null, null), null);
});

test("formatDetectionFeedback: flagged patterns come first, then suggested changes", () => {
  const result = detection(0.9, {
    flagged_patterns: ["Furthermore at the start"],
    suggested_changes: ["Use a contraction", "Vary sentence length"],
  });
  assert.equal(
    formatDetectionFeedback(result),
    "Flagged: Furthermore at the start\nSuggested: Use a contraction\nSuggested: Vary sentence length",
  );
});

test("formatDetectionFeedback: no patterns and no changes gives empty feedback", () => {
  assert.equal(formatDetectionFeedback(detection(0.5)), "");
});

test("formatDetectionFeedback: is capped at 5000 characters", () => {
  const long = detection(0.9, { suggested_changes: ["x".repeat(6000)] });
  assert.equal(formatDetectionFeedback(long).length, 5000);
});

test("DetectFormSchema: trims the text and defaults the comments to empty", () => {
  const parsed = DetectFormSchema.parse({ text_to_check: "  Hello there.  " });
  assert.equal(parsed.text_to_check, "Hello there.");
  assert.equal(parsed.additional_comments, "");
});

test("DetectFormSchema: blank text is rejected with the page message", () => {
  const parsed = DetectFormSchema.safeParse({ text_to_check: "   " });
  assert.equal(parsed.success, false);
  assert.equal(parsed.error?.issues[0]?.message, "Paste the text you want to analyze");
});

test("DetectFormSchema: text length limit is 50,000 characters inclusive", () => {
  assert.equal(DetectFormSchema.safeParse({ text_to_check: "a".repeat(50000) }).success, true);
  const tooLong = DetectFormSchema.safeParse({ text_to_check: "a".repeat(50001) });
  assert.equal(tooLong.success, false);
  assert.equal(tooLong.error?.issues[0]?.message, "Maximum 50,000 characters");
});

test("DetectFormSchema: comments over 2000 characters are rejected", () => {
  const result = DetectFormSchema.safeParse({ text_to_check: "ok", additional_comments: "c".repeat(2001) });
  assert.equal(result.success, false);
});

test("HumanizeFormSchema: tone defaults to conversational when omitted", () => {
  const parsed = HumanizeFormSchema.parse({ ai_text: "Some text." });
  assert.equal(parsed.target_tone, "conversational");
  assert.equal(parsed.detection_feedback, "");
  assert.equal(parsed.additional_comments, "");
});

test("HumanizeFormSchema: empty text and blank tone are rejected", () => {
  assert.equal(HumanizeFormSchema.safeParse({ ai_text: "  " }).success, false);
  assert.equal(HumanizeFormSchema.safeParse({ ai_text: "ok", target_tone: "   " }).success, false);
});

test("HumanizeFormSchema: feedback over 5000 characters is rejected", () => {
  const result = HumanizeFormSchema.safeParse({ ai_text: "ok", detection_feedback: "f".repeat(5001) });
  assert.equal(result.success, false);
});

test("AIDetectionResponseSchema: score must stay between 0 and 1", () => {
  const base = { verdict: "Mixed", reason: "r" };
  assert.equal(AIDetectionResponseSchema.safeParse({ ...base, ai_score: 0 }).success, true);
  assert.equal(AIDetectionResponseSchema.safeParse({ ...base, ai_score: 1 }).success, true);
  assert.equal(AIDetectionResponseSchema.safeParse({ ...base, ai_score: 1.2 }).success, false);
  assert.equal(AIDetectionResponseSchema.safeParse({ ...base, ai_score: -0.1 }).success, false);
});

test("AIDetectionResponseSchema: verdict must be one of the three labels", () => {
  const base = { ai_score: 0.5, reason: "r" };
  assert.equal(AIDetectionResponseSchema.safeParse({ ...base, verdict: "Maybe" }).success, false);
  assert.equal(AIDetectionResponseSchema.safeParse({ ...base, verdict: "Likely AI" }).success, true);
});

test("AIDetectionResponseSchema: missing lists default to empty", () => {
  const parsed = AIDetectionResponseSchema.parse({ ai_score: 0.5, verdict: "Mixed", reason: "r" });
  assert.deepEqual(parsed.flagged_patterns, []);
  assert.deepEqual(parsed.suggested_changes, []);
});

test("HumanizerResponseSchema: confidence must stay between 0 and 1", () => {
  const base = { humanized_text: "Rewritten." };
  assert.equal(HumanizerResponseSchema.safeParse({ ...base, confidence: 0.9 }).success, true);
  assert.equal(HumanizerResponseSchema.safeParse({ ...base, confidence: 1.5 }).success, false);
  assert.deepEqual(HumanizerResponseSchema.parse({ ...base, confidence: 0.9 }).changes_made, []);
});
