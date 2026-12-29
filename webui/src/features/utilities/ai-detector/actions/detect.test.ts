import { test } from "node:test";
import assert from "node:assert/strict";
import { detectTextAction } from "./detect";
import { humanizeTextAction } from "./humanize";

// Invalid input must be refused before any model or user lookup happens.
// These calls never reach getLlmForCurrentUser, so no network is needed.

test("detect: blank text returns the page message as a value, not a throw", async () => {
  const result = await detectTextAction({ text_to_check: "   ", additional_comments: "" });
  assert.deepEqual(result, { ok: false, error: "Paste the text you want to analyze" });
});

test("detect: over-long text is refused with the length message", async () => {
  const result = await detectTextAction({ text_to_check: "a".repeat(50001), additional_comments: "" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Maximum 50,000 characters");
});

test("humanize: blank text is refused before any rewrite", async () => {
  const result = await humanizeTextAction({
    ai_text: "",
    target_tone: "casual",
    detection_feedback: "",
    additional_comments: "",
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "The text to humanize is required");
});
