import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDraft } from "./milestones";
import { pathDraft } from "./path-draft";

test("short and long checkpoints both make valid drafts", () => {
  for (const text of ["Run 5k", "x".repeat(300), "Time an 800 m run"]) {
    assert.equal(validateDraft(pathDraft(text, "Running")).ok, true);
  }
  assert.equal(pathDraft("Run 5k", "Running").criterion, "Can show this: Run 5k");
});
