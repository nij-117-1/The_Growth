// src/features/learning/topic-suggestions/lib/next.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedTopic } from "../types";
import { nextUp, topicProgress } from "./next";

function topic(id: string, addedAt: string, done = false): SavedTopic {
  return { id, topicName: `Topic ${id}`, reason: "", done, addedAt };
}

test("nextUp returns the oldest topic that is not done", () => {
  const list = [
    topic("c", "2026-01-03T00:00:00.000Z"),
    topic("a", "2026-01-01T00:00:00.000Z"),
    topic("b", "2026-01-02T00:00:00.000Z"),
  ];
  assert.equal(nextUp(list)?.id, "a");
});

test("nextUp skips done topics even when they are older", () => {
  const list = [topic("a", "2026-01-01T00:00:00.000Z", true), topic("b", "2026-01-02T00:00:00.000Z")];
  assert.equal(nextUp(list)?.id, "b");
});

test("nextUp is null for an empty list or when everything is done", () => {
  assert.equal(nextUp([]), null);
  assert.equal(nextUp([topic("a", "2026-01-01T00:00:00.000Z", true)]), null);
});

test("nextUp does not reorder or mutate its input", () => {
  const list = [topic("b", "2026-01-02T00:00:00.000Z"), topic("a", "2026-01-01T00:00:00.000Z")];
  nextUp(list);
  assert.deepEqual(
    list.map((item) => item.id),
    ["b", "a"],
  );
});

test("topicProgress counts done topics and rounds the percent down", () => {
  const list = [
    topic("a", "2026-01-01T00:00:00.000Z", true),
    topic("b", "2026-01-02T00:00:00.000Z"),
    topic("c", "2026-01-03T00:00:00.000Z"),
  ];
  assert.deepEqual(topicProgress(list), { total: 3, done: 1, percent: 33 });
});

test("topicProgress is zero for an empty list", () => {
  assert.deepEqual(topicProgress([]), { total: 0, done: 0, percent: 0 });
});
