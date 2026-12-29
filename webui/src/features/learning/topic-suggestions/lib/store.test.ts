// src/features/learning/topic-suggestions/lib/store.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedTopic } from "../types";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { changeTopicsFor, loadTopicsFor } from "./store";
import { removeTopic, toggleTopic } from "./topics";

const NOW = "2026-01-01T00:00:00.000Z";
const SUBJECT_A: MasterSubjectScope = { activeId: "subj-a", legacyId: "subj-a" };
const SUBJECT_B: MasterSubjectScope = { activeId: "subj-b", legacyId: "subj-a" };
const NO_SUBJECT: MasterSubjectScope = { activeId: null, legacyId: null };

function topic(id: string, topicName: string, masterSubjectId?: string): SavedTopic {
  return {
    id,
    topicName,
    reason: "Builds on basics",
    done: false,
    addedAt: NOW,
    ...(masterSubjectId ? { masterSubjectId } : {}),
  };
}

test("empty state: a learner with no saved file gets an empty list for any subject", async () => {
  assert.deepEqual(await loadTopicsFor("learner-empty", SUBJECT_A), []);
  assert.deepEqual(await loadTopicsFor("learner-empty", NO_SUBJECT), []);
});

test("saving a topic tags it with the active subject and it reloads under that subject", async () => {
  const user = "learner-save";
  const saved = await changeTopicsFor(user, SUBJECT_A, (current) => [...current, topic("t1", "Networking")]);

  assert.equal(saved.length, 1);
  assert.equal(saved[0].masterSubjectId, "subj-a");
  assert.deepEqual(await loadTopicsFor(user, SUBJECT_A), saved);
});

test("subject isolation: topics of one subject do not appear under another", async () => {
  const user = "learner-isolation";
  await changeTopicsFor(user, SUBJECT_A, (current) => [...current, topic("a1", "Networking", "subj-a")]);
  await changeTopicsFor(user, SUBJECT_B, (current) => {
    assert.deepEqual(current, [], "subject B must not see subject A's topic");
    return [...current, topic("b1", "Pottery")];
  });

  assert.deepEqual(
    (await loadTopicsFor(user, SUBJECT_A)).map((t) => t.topicName),
    ["Networking"],
  );
  assert.deepEqual(
    (await loadTopicsFor(user, SUBJECT_B)).map((t) => t.topicName),
    ["Pottery"],
  );
});

test("a change on one subject keeps the other subject's records exactly as stored", async () => {
  const user = "learner-keep";
  await changeTopicsFor(user, SUBJECT_A, (current) => [...current, topic("a1", "Networking", "subj-a")]);
  await changeTopicsFor(user, SUBJECT_B, (current) => [...current, topic("b1", "Pottery")]);
  await changeTopicsFor(user, SUBJECT_A, (current) => removeTopic(current, "a1"));

  assert.deepEqual(await loadTopicsFor(user, SUBJECT_A), []);
  assert.deepEqual(
    (await loadTopicsFor(user, SUBJECT_B)).map((t) => t.id),
    ["b1"],
  );
});

test("legacy records without a tag belong to the oldest subject only", async () => {
  const user = "learner-legacy";
  await changeTopicsFor(user, SUBJECT_A, (current) => [...current, topic("old", "Old topic")]);

  // The untagged record is stored with no subject, so it stays with the oldest subject.
  assert.deepEqual(
    (await loadTopicsFor(user, SUBJECT_A)).map((t) => t.id),
    ["old"],
  );
  assert.deepEqual(await loadTopicsFor(user, SUBJECT_B), []);
});

test("ticks and removals apply only to the matching topic", async () => {
  const user = "learner-tick";
  await changeTopicsFor(user, SUBJECT_A, (current) => [...current, topic("t1", "One"), topic("t2", "Two")]);
  const ticked = await changeTopicsFor(user, SUBJECT_A, (current) => toggleTopic(current, "t2"));

  assert.deepEqual(
    ticked.map((t) => [t.id, t.done]),
    [
      ["t1", false],
      ["t2", true],
    ],
  );
});

test("a change cannot add a topic that carries an id already held by another subject", async () => {
  const user = "learner-clash";
  await changeTopicsFor(user, SUBJECT_B, (current) => [...current, topic("shared", "Pottery")]);
  const result = await changeTopicsFor(user, SUBJECT_A, (current) => [...current, topic("shared", "Networking")]);

  assert.deepEqual(result.map((t) => t.topicName), []);
  assert.deepEqual(
    (await loadTopicsFor(user, SUBJECT_B)).map((t) => t.topicName),
    ["Pottery"],
  );
});

test("error path: changing topics with no active subject throws and writes nothing", async () => {
  const user = "learner-nosubject";
  await assert.rejects(changeTopicsFor(user, NO_SUBJECT, (current) => [...current, topic("x", "X")]), {
    message: "Choose a master subject first from the Learn page.",
  });
  assert.deepEqual(await loadTopicsFor(user, SUBJECT_A), []);
});

test("invalid username is rejected so data cannot leave the user folder", async () => {
  await assert.rejects(loadTopicsFor("../escape", SUBJECT_A), { message: "Invalid username for user data." });
});
