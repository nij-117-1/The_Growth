import assert from "node:assert/strict";
import { test } from "node:test";
import { storyTopic } from "./TopicStep";

const base = { id: "s1", title: "The flood", scene: "", problem: "", turn: "", point: "", createdAt: "2026-01-01T00:00:00.000Z", told: [] };

test("a story becomes a topic whose prompt is its title", () => {
  const topic = storyTopic(base);
  assert.equal(topic.text, "Tell the story: The flood");
  assert.equal(topic.source, "story");
  assert.equal(topic.storyId, "s1");
});

test("the story's point is the way in, and an empty point gives no angle", () => {
  assert.equal(storyTopic({ ...base, point: "Plan for water." }).angle, "Plan for water.");
  assert.equal(storyTopic(base).angle, undefined);
});
