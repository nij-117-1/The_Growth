import { test } from "node:test";
import assert from "node:assert/strict";
import { candidatePhrases, countMarked, markFlaggedText } from "./highlight";

const plain = (segments: ReturnType<typeof markFlaggedText>) =>
  segments.map((segment) => (segment.flagged ? `[${segment.text}]` : segment.text)).join("");

test("marks a flagged word in place, ignoring case", () => {
  const segments = markFlaggedText("Furthermore, we ship. furthermore again.", ["Furthermore"]);
  assert.equal(plain(segments), "[Furthermore], we ship. [furthermore] again.");
  assert.equal(countMarked(segments), 2);
});

test("uses the quoted phrase when a note quotes one", () => {
  const pattern = 'Stacked transitions such as "In conclusion" near the end';
  assert.deepEqual(candidatePhrases(pattern), ["In conclusion"]);
  const segments = markFlaggedText("Good point. In conclusion, we win.", [pattern]);
  assert.equal(plain(segments), "Good point. [In conclusion], we win.");
});

test("matches across differing spacing", () => {
  const segments = markFlaggedText("so  in\nconclusion this", ["in conclusion"]);
  assert.equal(plain(segments), "so  [in\nconclusion] this");
});

test("a free-text note that is not in the text marks nothing", () => {
  const segments = markFlaggedText("Plain sentence here.", ["repetitive transitions"]);
  assert.deepEqual(segments, [{ text: "Plain sentence here.", flagged: false }]);
  assert.equal(countMarked(segments), 0);
});

test("overlapping matches merge into one mark", () => {
  const segments = markFlaggedText("the best of the best", ["best of the", "of the best"]);
  assert.equal(plain(segments), "the [best of the best]");
});

test("regex characters in a note are matched literally", () => {
  const segments = markFlaggedText("costs (roughly) 5.00 dollars", ["(roughly) 5.00"]);
  assert.equal(plain(segments), "costs [(roughly) 5.00] dollars");
});

test("too-short and empty notes are ignored", () => {
  assert.deepEqual(candidatePhrases('"a"'), []);
  assert.deepEqual(candidatePhrases("   "), []);
  assert.deepEqual(markFlaggedText("abc", [""]), [{ text: "abc", flagged: false }]);
});

test("empty text gives no segments", () => {
  assert.deepEqual(markFlaggedText("", ["Furthermore"]), []);
});
