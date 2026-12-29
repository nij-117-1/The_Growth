/**
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/story-sayer/types/index.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AddChapterSchema, CorrectionSchema, MAX_NOTES, MAX_TOPIC, StartThreadSchema, STORY_STYLES } from "./index";

test("start: a valid topic, style and optional notes are accepted and trimmed", () => {
  const parsed = StartThreadSchema.parse({ topic: "  FastAPI  ", style: "Adventure quest" });
  assert.equal(parsed.topic, "FastAPI");
  assert.equal(parsed.notes, "");
});

test("start: every listed style is accepted", () => {
  for (const style of STORY_STYLES) {
    assert.equal(StartThreadSchema.safeParse({ topic: "Routing", style }).success, true, style);
  }
});

test("start: invalid input is refused with a clear message", () => {
  const cases: [unknown, RegExp][] = [
    [{ topic: "A", style: "Science fiction" }, /at least 2 characters/],
    [{ topic: "   ", style: "Science fiction" }, /at least 2 characters/],
    [{ topic: "x".repeat(MAX_TOPIC + 1), style: "Science fiction" }, /too_big|at most|160/],
    [{ topic: "Routing", style: "Western" }, /Invalid/],
    [{ topic: "Routing", style: "Science fiction", notes: "n".repeat(MAX_NOTES + 1) }, /Keep notes under/],
  ];
  for (const [input, message] of cases) {
    const result = StartThreadSchema.safeParse(input);
    assert.equal(result.success, false);
    assert.match(result.error!.issues.map((i) => i.message).join(" "), message);
  }
});

test("add chapter: parentId defaults to null (a new topic, not a subtopic)", () => {
  assert.equal(AddChapterSchema.parse({ topic: "Pydantic" }).parentId, null);
  assert.equal(AddChapterSchema.parse({ topic: "Pydantic", parentId: "ch-1" }).parentId, "ch-1");
});

test("add chapter: a short topic is refused", () => {
  assert.equal(AddChapterSchema.safeParse({ topic: "A" }).success, false);
});

test("correction: empty is allowed, long text is refused", () => {
  assert.equal(CorrectionSchema.parse(undefined), "");
  assert.equal(CorrectionSchema.parse("  The port is 8000.  "), "The port is 8000.");
  assert.equal(CorrectionSchema.safeParse("c".repeat(601)).success, false);
  assert.equal(CorrectionSchema.safeParse("c".repeat(600)).success, true);
});
