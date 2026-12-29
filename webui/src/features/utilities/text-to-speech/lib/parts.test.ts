import { test } from "node:test";
import assert from "node:assert/strict";
import { PART_CHARS, toSpeechParts } from "./parts";

test("plain text with maths symbols is read unchanged", () => {
  assert.deepEqual(toSpeechParts("What is 5 * 3? Show _all_ steps."), ["What is 5 * 3? Show _all_ steps."]);
});

test("Markdown heading and bold marks are removed when the text looks like Markdown", () => {
  const parts = toSpeechParts("# Shopping\n\nBuy **milk** and eggs.");
  assert.equal(parts.join(" "), "Shopping Buy milk and eggs.");
});

test("Markdown links keep their label and drop the URL", () => {
  const parts = toSpeechParts("Read [the guide](https://example.com/guide) first. Then **rest**.");
  assert.equal(parts.join(" "), "Read the guide first. Then rest.");
});

test("empty and whitespace-only text gives no passages", () => {
  assert.deepEqual(toSpeechParts(""), []);
  assert.deepEqual(toSpeechParts("   \n  "), []);
});

test("every passage stays within PART_CHARS, even for one long sentence", () => {
  const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
  const parts = toSpeechParts(long);
  assert.ok(parts.length > 1);
  for (const part of parts) assert.ok(part.length <= PART_CHARS, `passage too long: ${part.length}`);
  assert.equal(parts.join(" "), long);
});

test("sentences are kept whole when they fit in one passage", () => {
  assert.deepEqual(toSpeechParts("First sentence. Second sentence!"), ["First sentence. Second sentence!"]);
});
