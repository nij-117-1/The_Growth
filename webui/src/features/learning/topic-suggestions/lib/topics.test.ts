// src/features/learning/topic-suggestions/lib/topics.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedTopic } from "../types";
import { appendTopics, clearDone, describeAppend, listHistory, removeTopic, toggleTopic } from "./topics";

const NOW = "2026-01-01T00:00:00.000Z";

function saved(id: string, topicName: string, done = false): SavedTopic {
  return { id, topicName, reason: "Builds on what you know", done, addedAt: NOW };
}

function ctxWithIds(...ids: string[]) {
  const queue = [...ids];
  return { now: NOW, newId: () => queue.shift() ?? "fallback-id" };
}

test("happy path: new suggestions join the end of the list, unticked and timestamped", () => {
  const result = appendTopics(
    [saved("a", "Networking")],
    [
      { topicName: "Cryptography", reason: "Next step after basics" },
      { topicName: "Threat modelling", reason: "Uses the same concepts" },
    ],
    ctxWithIds("b", "c"),
  );

  assert.equal(result.added, 2);
  assert.equal(result.skipped, 0);
  assert.deepEqual(
    result.topics.map((topic) => topic.topicName),
    ["Networking", "Cryptography", "Threat modelling"],
  );
  assert.equal(result.topics[1].id, "b");
  assert.equal(result.topics[1].done, false);
  assert.equal(result.topics[1].addedAt, NOW);
  assert.equal(describeAppend(result.added, result.skipped), "Added 2 topics to your list.");
});

test("a name already on the list is skipped, ignoring case and spaces", () => {
  const result = appendTopics(
    [saved("a", "Networking")],
    [
      { topicName: "  networking ", reason: "Duplicate" },
      { topicName: "Cryptography", reason: "New" },
    ],
    ctxWithIds("b"),
  );

  assert.equal(result.added, 1);
  assert.equal(result.skipped, 1);
  assert.equal(result.topics.length, 2);
  assert.equal(describeAppend(result.added, result.skipped), "Added 1 topic to your list. 1 was already there.");
});

test("empty state: an empty list and no suggestions give an empty result and the already-there message", () => {
  const result = appendTopics([], [], ctxWithIds());

  assert.deepEqual(result.topics, []);
  assert.equal(result.added, 0);
  assert.equal(describeAppend(0, 0), "Those topics are already in your list.");
});

test("tick, remove and clear-done change only the matching topics", () => {
  const list = [saved("a", "Networking"), saved("b", "Cryptography", true), saved("c", "Threat modelling")];

  assert.equal(toggleTopic(list, "a")[0].done, true);
  assert.deepEqual(
    removeTopic(list, "b").map((topic) => topic.id),
    ["a", "c"],
  );
  assert.deepEqual(
    clearDone(list).map((topic) => topic.id),
    ["a", "c"],
  );
});

test("error path: an unknown id leaves the list exactly as it was", () => {
  const list = [saved("a", "Networking")];

  assert.deepEqual(toggleTopic(list, "missing"), list);
  assert.deepEqual(removeTopic(list, "missing"), list);
});

test("history for the model drops the oldest names when the text is too long", () => {
  const list = [saved("a", "Alpha"), saved("b", "Beta"), saved("c", "Gamma")];

  assert.equal(listHistory(list), "Alpha\nBeta\nGamma");
  assert.equal(listHistory(list, 11), "Beta\nGamma");
});
