// src/features/learning/topic-of-the-day/lib/task-mirrors.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SavedTopic } from "../types";
import { generalTaskForTopic, generalTaskIdFor } from "./general-tasks";
import { learningTaskIdFor, taskForTopic } from "./learning-list";

function topic(overrides: Partial<SavedTopic> = {}): SavedTopic {
  return {
    id: "topic-1",
    broadId: "b-bio",
    focus: "",
    createdAt: Date.UTC(2026, 2, 1, 8, 0, 0),
    date: "2026-03-01",
    title: "Cell membrane transport",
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

test("both mirrors use the same stable id for a topic, so a repeat add is a no-op", () => {
  assert.equal(learningTaskIdFor("topic-1"), "topic-of-the-day-topic-1");
  assert.equal(generalTaskIdFor("topic-1"), "topic-of-the-day-topic-1");
  assert.equal(taskForTopic(topic(), "Biology").id, learningTaskIdFor("topic-1"));
  assert.equal(generalTaskForTopic(topic(), "Biology").id, generalTaskIdFor("topic-1"));
});

test("learning task: title, description and done state follow the topic", () => {
  const open = taskForTopic(topic({ level: "Advanced", focus: "Osmosis" }), "Biology");
  assert.equal(open.title, "Cell membrane transport");
  assert.equal(open.difficulty, "Advanced");
  assert.equal(open.done, false);
  assert.match(open.description, /Topic of the day under Biology, 2026-03-01\. Focus: Osmosis\./);

  const finished = taskForTopic(topic({ doneAt: 1 }), "Biology");
  assert.equal(finished.done, true);
});

test("learning task: an untitled topic gets a placeholder title and no level gives empty difficulty", () => {
  const task = taskForTopic(topic({ title: "" }), "Biology");
  assert.equal(task.title, "Untitled topic");
  assert.equal(task.difficulty, "");
  assert.equal(task.addedAt, "2026-03-01T08:00:00.000Z");
});

test("general task: due on the topic date, in the skill's project, and completed with the topic", () => {
  const open = generalTaskForTopic(topic(), "Biology");
  assert.equal(open.dueDate, "2026-03-01");
  assert.ok(open.projectId, "a subject-tagged topic goes into that subject's project");
  assert.equal(open.completed, false);
  assert.equal(open.completedAt, null);
  assert.equal(open.topicId, "topic-1");

  const done = generalTaskForTopic(topic({ doneAt: Date.UTC(2026, 2, 1, 9, 0, 0) }), "Biology");
  assert.equal(done.completed, true);
  assert.equal(done.completedAt, "2026-03-01T09:00:00.000Z");
});

test("general task: a topic with no subject tag is not placed in any project", () => {
  assert.equal(generalTaskForTopic(topic({ masterSubjectId: undefined }), "Biology").projectId, null);
});

test("general task: a missing focus adds no focus sentence to the notes", () => {
  assert.doesNotMatch(generalTaskForTopic(topic({ focus: "" }), "Biology").notes, /Focus:/);
});
