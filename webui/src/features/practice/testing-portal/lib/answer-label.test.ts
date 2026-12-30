/**
 * Tests for answerLabel. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/answer-label.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ANSWER_LABEL_MAX, answerLabel } from "./answer-label";

test("keeps a short question as it is, with spaces collapsed", () => {
  assert.equal(answerLabel("  How would you   design a rate limiter? "), "How would you design a rate limiter?");
});

test("an empty or blank question gets a fallback name", () => {
  assert.equal(answerLabel("   "), "Untitled question");
  assert.equal(answerLabel(""), "Untitled question");
});

test("a long question is cut at a word boundary with an ellipsis", () => {
  const long = "Explain the trade-offs between consensus mechanisms, sharding, replication lag and cache invalidation in large distributed systems";
  const label = answerLabel(long);
  assert.ok(label.length <= ANSWER_LABEL_MAX, `length ${label.length}`);
  assert.ok(label.endsWith("…"));
  assert.ok(long.startsWith(label.slice(0, -1)));
  assert.ok(!label.slice(0, -1).endsWith(" "));
});

test("a question exactly at the limit is not cut", () => {
  const exact = "a".repeat(ANSWER_LABEL_MAX);
  assert.equal(answerLabel(exact), exact);
});

test("a long run with no spaces is cut without a boundary", () => {
  const label = answerLabel("x".repeat(200));
  assert.equal(label, `${"x".repeat(ANSWER_LABEL_MAX - 1)}…`);
});
