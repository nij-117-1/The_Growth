// src/features/learning/topic-of-the-day/lib/library-rules.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SavedTopic, TopicLibrary } from "../types";
import {
  addBroadTopic,
  addTopic,
  countDone,
  deleteBroadTopic,
  deleteTopics,
  EMPTY_TOPIC_LIBRARY,
  setTopicDone,
  setTopicFocus,
  todayTopicFor,
  topicsFor,
} from "./library";

function topic(id: string, overrides: Partial<SavedTopic> = {}): SavedTopic {
  return {
    id,
    broadId: "b-bio",
    focus: "",
    createdAt: 1000,
    date: "2026-03-01",
    title: `Topic ${id}`,
    whyItMatters: "",
    keyIdeas: [],
    explanation: "",
    workedExample: "",
    starterQuestion: "",
    tryToday: "",
    masterSubjectId: "bio",
    ...overrides,
  };
}

const base: TopicLibrary = {
  broadTopics: [
    { id: "b-bio", name: "Biology", masterSubjectId: "bio" },
    { id: "b-chem", name: "Chemistry", masterSubjectId: "bio" },
  ],
  topics: [
    topic("old", { createdAt: 1000, date: "2026-02-28" }),
    topic("new", { createdAt: 3000, date: "2026-03-01" }),
    topic("other", { broadId: "b-chem", createdAt: 2000, date: "2026-03-01" }),
  ],
};

test("topicsFor: returns one broader topic's topics, newest first", () => {
  assert.deepEqual(topicsFor(base, "b-bio").map((item) => item.id), ["new", "old"]);
  assert.deepEqual(topicsFor(base, "b-missing"), []);
  assert.deepEqual(topicsFor(EMPTY_TOPIC_LIBRARY, "b-bio"), []);
});

test("todayTopicFor: finds the newest topic dated today under that broader topic only", () => {
  assert.equal(todayTopicFor(base, "b-bio", "2026-03-01")?.id, "new");
  assert.equal(todayTopicFor(base, "b-bio", "2026-03-02"), undefined, "no topic for a day with none saved");
  assert.equal(todayTopicFor(base, "b-chem", "2026-03-01")?.id, "other");
});

test("countDone: counts only topics with a completion time", () => {
  const cases: [SavedTopic[], number][] = [
    [[], 0],
    [[topic("a")], 0],
    [[topic("a", { doneAt: 5 }), topic("b"), topic("c", { doneAt: 0 })], 2],
  ];
  for (const [topics, expected] of cases) assert.equal(countDone(topics), expected);
});

test("setTopicDone: sets and clears the completion time, and leaves other topics alone", () => {
  const done = setTopicDone(base, "new", 9000);
  assert.equal(done.topics.find((item) => item.id === "new")?.doneAt, 9000);
  assert.equal(done.topics.find((item) => item.id === "old")?.doneAt, undefined);

  const undone = setTopicDone(done, "new", undefined);
  assert.equal("doneAt" in (undone.topics.find((item) => item.id === "new") ?? {}), false);
});

test("setTopicDone and setTopicFocus do not change the input library", () => {
  const snapshot = JSON.stringify(base);
  setTopicDone(base, "new", 1);
  setTopicFocus(base, "new", "Membranes");
  assert.equal(JSON.stringify(base), snapshot);
});

test("setTopicFocus: changes only the focus of the matching topic", () => {
  const next = setTopicFocus(base, "new", "Membranes");
  assert.equal(next.topics.find((item) => item.id === "new")?.focus, "Membranes");
  assert.equal(next.topics.find((item) => item.id === "old")?.focus, "");
  assert.equal(setTopicFocus(base, "missing", "x").topics.length, 3);
});

test("addBroadTopic: adds with a fresh id and the subject tag", () => {
  const first = addBroadTopic(EMPTY_TOPIC_LIBRARY, "Physics", "bio");
  const second = addBroadTopic(first, "Physics", "bio");
  assert.equal(first.broadTopics[0].masterSubjectId, "bio");
  assert.notEqual(first.broadTopics[0].id, second.broadTopics[1].id, "each broader topic gets its own id");
  assert.match(first.broadTopics[0].id, /^broad-/);
});

test("addTopic: appends the topic and keeps the existing ones", () => {
  const next = addTopic(base, topic("extra"));
  assert.equal(next.topics.length, base.topics.length + 1);
  assert.equal(next.topics.at(-1)?.id, "extra");
});

test("deleteBroadTopic: removes the broader topic and only its own topics", () => {
  const next = deleteBroadTopic(base, "b-bio");
  assert.deepEqual(next.broadTopics.map((item) => item.id), ["b-chem"]);
  assert.deepEqual(next.topics.map((item) => item.id), ["other"]);
});

test("deleteBroadTopic: unknown id changes nothing", () => {
  const next = deleteBroadTopic(base, "b-missing");
  assert.equal(next.broadTopics.length, 2);
  assert.equal(next.topics.length, 3);
});

test("deleteTopics: removes the listed topics and ignores unknown ids", () => {
  const cases: [string[], string[]][] = [
    [["old"], ["new", "other"]],
    [["old", "other", "missing"], ["new"]],
    [[], ["old", "new", "other"]],
  ];
  for (const [ids, expected] of cases) {
    assert.deepEqual(deleteTopics(base, ids).topics.map((item) => item.id), expected, `delete ${ids.join(",")}`);
  }
});
