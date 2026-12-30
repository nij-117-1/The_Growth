import { test } from "node:test";
import assert from "node:assert/strict";
import { PATTERN_STARTERS } from "./starters";
import { PatternFormSchema } from "./schema";

test("every starter topic is accepted by the form schema", () => {
  for (const starter of PATTERN_STARTERS) {
    assert.equal(PatternFormSchema.safeParse({ topic: starter.topic }).success, true, starter.label);
  }
});

test("starter labels and topics are unique and not empty", () => {
  const labels = new Set(PATTERN_STARTERS.map((starter) => starter.label));
  const topics = new Set(PATTERN_STARTERS.map((starter) => starter.topic));
  assert.equal(labels.size, PATTERN_STARTERS.length);
  assert.equal(topics.size, PATTERN_STARTERS.length);
  for (const starter of PATTERN_STARTERS) {
    assert.ok(starter.label.trim() && starter.topic.trim());
  }
});
