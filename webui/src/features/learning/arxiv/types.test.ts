// src/features/learning/arxiv/types.test.ts
/** Run with: node /tmp/opencode/run-test.cjs src/features/learning/arxiv/types.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PaperRefInputSchema, QuestionSchema, SuggestFormSchema } from "./types";

test("SuggestFormSchema: trims the interest and defaults the sort to relevance", () => {
  const parsed = SuggestFormSchema.parse({ interest: "  graph neural networks  " });
  assert.deepEqual(parsed, { interest: "graph neural networks", sort: "relevance" });
  assert.equal(SuggestFormSchema.parse({ interest: "graph networks", sort: "date" }).sort, "date");
});

test("SuggestFormSchema: invalid interests and sorts are rejected", () => {
  const cases: Array<[string, unknown]> = [
    ["empty", { interest: "" }],
    ["too short after trim", { interest: "  ab  " }],
    ["too long", { interest: "x".repeat(301) }],
    ["unknown sort", { interest: "graph networks", sort: "popular" }],
    ["missing interest", { sort: "date" }],
  ];
  for (const [label, input] of cases) {
    assert.equal(SuggestFormSchema.safeParse(input).success, false, label);
  }
});

test("SuggestFormSchema: the minimum length is 3 characters and the maximum is 300", () => {
  assert.equal(SuggestFormSchema.safeParse({ interest: "abc" }).success, true);
  assert.equal(SuggestFormSchema.safeParse({ interest: "x".repeat(300) }).success, true);
});

test("QuestionSchema: trims the question, rejects blank input and questions over 2000 characters", () => {
  assert.equal(QuestionSchema.parse({ question: "  What is the loss?  " }).question, "What is the loss?");
  const cases: Array<[string, unknown]> = [
    ["blank", { question: "   " }],
    ["missing", {}],
    ["over 2000 characters", { question: "q".repeat(2001) }],
  ];
  for (const [label, input] of cases) {
    assert.equal(QuestionSchema.safeParse(input).success, false, label);
  }
  assert.equal(QuestionSchema.safeParse({ question: "q".repeat(2000) }).success, true);
});

test("PaperRefInputSchema: needs at least 3 characters, and trims the reference", () => {
  assert.equal(PaperRefInputSchema.parse({ paper: "  1706.03762  " }).paper, "1706.03762");
  assert.equal(PaperRefInputSchema.safeParse({ paper: "ab" }).success, false);
  assert.equal(PaperRefInputSchema.safeParse({ paper: "x".repeat(301) }).success, false);
});
