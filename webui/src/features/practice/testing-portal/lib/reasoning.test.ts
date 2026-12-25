/**
 * Tests for reasoningMarkdown. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/reasoning.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { reasoningMarkdown } from "./reasoning";

test("ordinary text is returned unchanged", () => {
  const text = "The answer follows from the second premise.";
  assert.equal(reasoningMarkdown(text), text);
});

test("a JSON array of strings becomes a Markdown list", () => {
  assert.equal(reasoningMarkdown('["First step", "Second step"]'), "- First step\n- Second step");
});

test("leading whitespace before the JSON array is allowed", () => {
  assert.equal(reasoningMarkdown('  ["one"]'), "- one");
});

test("text that starts with a bracket but is not JSON is returned unchanged", () => {
  const text = "[Note] this is a plain sentence.";
  assert.equal(reasoningMarkdown(text), text);
});

test("a JSON array that is not all strings is returned unchanged", () => {
  const text = '["ok", 2, "fine"]';
  assert.equal(reasoningMarkdown(text), text);
});

test("a JSON value that is not an array is returned unchanged", () => {
  const text = '{"a": "b"}';
  assert.equal(reasoningMarkdown(text), text);
});
