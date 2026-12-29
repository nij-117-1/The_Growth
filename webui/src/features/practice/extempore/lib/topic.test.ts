import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_TOPIC_CHARS, PREP_SECONDS, TIME_MINUTES, topicSchema } from "./topic";

test("a topic with an angle is accepted and trimmed", () => {
  const parsed = topicSchema.parse({ topic: "  A small thing that made your week better.  ", angle: "Start with the day it happened." });
  assert.equal(parsed.topic, "A small thing that made your week better.");
});

test("empty, blank or missing fields are rejected", () => {
  const cases = [
    { topic: "", angle: "x" },
    { topic: "   ", angle: "x" },
    { topic: "Ok", angle: "" },
    { angle: "x" },
    { topic: "Ok" },
  ];
  for (const input of cases) assert.equal(topicSchema.safeParse(input).success, false, JSON.stringify(input));
});

test("length limits are enforced at the boundary", () => {
  assert.equal(topicSchema.safeParse({ topic: "t".repeat(160), angle: "a".repeat(200) }).success, true);
  assert.equal(topicSchema.safeParse({ topic: "t".repeat(161), angle: "a" }).success, false);
  assert.equal(topicSchema.safeParse({ topic: "t", angle: "a".repeat(201) }).success, false);
});

test("the setup choices are the offered minutes and prep times", () => {
  assert.deepEqual([...TIME_MINUTES], [1, 2, 3]);
  assert.deepEqual([...PREP_SECONDS], [0, 30, 60]);
  assert.equal(MAX_TOPIC_CHARS, 200);
});
