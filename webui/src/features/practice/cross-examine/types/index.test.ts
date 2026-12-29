/**
 * Run from webui/:
 *   node /tmp/opencode/run-test.cjs src/features/practice/cross-examine/types/index.test.ts
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { caseRequestSchema, exchangeSchema, judgementSchema, pickSchema, replySchema, MAX_QUESTION_CHARS, MAX_REPLY_CHARS, MAX_STORY_CHARS } from "./index";

test("a case request needs a known setting and level", () => {
  assert.ok(caseRequestSchema.safeParse({ setting: "Hotel", level: "Hard" }).success);
  for (const bad of [{ setting: "Castle", level: "Easy" }, { setting: "Office", level: "Impossible" }, { setting: "Office" }, {}]) {
    assert.ok(!caseRequestSchema.safeParse(bad).success, JSON.stringify(bad));
  }
});

test("a pick is three whole, non-negative indexes, and the liar is one of three witnesses", () => {
  assert.ok(pickSchema.safeParse({ liar: 0, sentence: 0, evidence: 0 }).success);
  assert.ok(pickSchema.safeParse({ liar: 2, sentence: 4, evidence: 6 }).success);
  for (const bad of [
    { liar: 3, sentence: 0, evidence: 0 },
    { liar: -1, sentence: 0, evidence: 0 },
    { liar: 1.5, sentence: 0, evidence: 0 },
    { liar: 0, sentence: -1, evidence: 0 },
    { liar: 0, sentence: 0 },
    { liar: "1", sentence: 0, evidence: 0 },
  ]) {
    assert.ok(!pickSchema.safeParse(bad).success, JSON.stringify(bad));
  }
});

test("a question is trimmed, must have words, and is capped", () => {
  const ok = exchangeSchema.safeParse({ witness: 1, question: "  Where were you?  ", answer: "" });
  assert.ok(ok.success);
  assert.equal(ok.data.question, "Where were you?");
  assert.ok(exchangeSchema.safeParse({ witness: 0, question: "x".repeat(MAX_QUESTION_CHARS), answer: "a" }).success);
  for (const bad of [
    { witness: 0, question: "   ", answer: "a" },
    { witness: 0, question: "x".repeat(MAX_QUESTION_CHARS + 1), answer: "a" },
    { witness: 3, question: "Why?", answer: "a" },
    { witness: 0, question: "Why?", answer: "a".repeat(801) },
  ]) {
    assert.ok(!exchangeSchema.safeParse(bad).success, `${bad.question.length} ${bad.witness}`);
  }
});

test("a reply in the story game is capped, and a blank reply is allowed", () => {
  assert.ok(replySchema.safeParse({ question: "Where?", answer: "" }).success);
  assert.ok(replySchema.safeParse({ question: "Where?", answer: "a".repeat(MAX_REPLY_CHARS) }).success);
  assert.ok(!replySchema.safeParse({ question: "Where?", answer: "a".repeat(MAX_REPLY_CHARS + 1) }).success);
  assert.ok(MAX_STORY_CHARS > MAX_REPLY_CHARS);
});

test("a judgement holds at most four clashes and each needs both quotes", () => {
  const clash = { why: "w", your_quote: "q", other_quote: "o" };
  const base = { reasoning: "r", admission: "", advice: "a" };
  assert.ok(judgementSchema.safeParse({ ...base, clashes: [clash, clash, clash, clash] }).success);
  assert.ok(!judgementSchema.safeParse({ ...base, clashes: [clash, clash, clash, clash, clash] }).success);
  assert.ok(!judgementSchema.safeParse({ ...base, clashes: [{ why: "w", your_quote: "q" }] }).success);
  assert.ok(!judgementSchema.safeParse({ ...base, clashes: [], advice: "" }).success);
});
