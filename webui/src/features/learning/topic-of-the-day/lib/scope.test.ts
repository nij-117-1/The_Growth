// src/features/learning/topic-of-the-day/lib/scope.test.ts
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/topic-of-the-day/lib/scope.test.ts')"
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SavedTopic, TopicLibrary } from "../types";
import { dailyDate } from "./daily";
import { EMPTY_TOPIC_LIBRARY, findBroadTopic, keepOutOfScope, sanitizeLibrary, scopeLibrary, topicsFor } from "./library";

function topic(id: string, broadId: string, masterSubjectId: string | undefined, createdAt = 1): SavedTopic {
  return {
    id,
    broadId,
    masterSubjectId,
    focus: "",
    createdAt,
    date: "2026-01-05",
    title: `Topic ${id}`,
    whyItMatters: "",
    keyIdeas: [],
    explanation: "",
    workedExample: "",
    starterQuestion: "",
    tryToday: "",
  };
}

// Two subjects, "bio" and "chem". Each has a broader topic and a topic.
const library: TopicLibrary = {
  broadTopics: [
    { id: "b-bio", name: "Biology", masterSubjectId: "bio" },
    { id: "b-chem", name: "Chemistry", masterSubjectId: "chem" },
  ],
  topics: [topic("t-bio", "b-bio", "bio"), topic("t-chem", "b-chem", "chem")],
};

const bioScope = { activeId: "bio", legacyId: "bio" };
const chemScope = { activeId: "chem", legacyId: "bio" };

test("happy path: the active subject sees only its own broader topics and topics", () => {
  const visible = scopeLibrary(library, bioScope);
  assert.deepEqual(visible.broadTopics.map((item) => item.id), ["b-bio"]);
  assert.deepEqual(visible.topics.map((item) => item.id), ["t-bio"]);
});

test("skill rule: an item saved under one subject does not show under another", () => {
  assert.equal(scopeLibrary(library, chemScope).topics.some((item) => item.id === "t-bio"), false);
  assert.equal(scopeLibrary(library, bioScope).topics.some((item) => item.id === "t-chem"), false);
});

test("legacy: an untagged record belongs to the oldest subject, so it does not vanish", () => {
  const legacy: TopicLibrary = { broadTopics: [{ id: "b-old", name: "Old" }], topics: [topic("t-old", "b-old", undefined)] };
  assert.deepEqual(scopeLibrary(legacy, bioScope).topics.map((item) => item.id), ["t-old"]);
  assert.deepEqual(scopeLibrary(legacy, chemScope).topics, []);
});

test("saving under one subject keeps the other subject's records as they were", () => {
  const changed: TopicLibrary = {
    broadTopics: [{ id: "b-new", name: "Physics", masterSubjectId: "chem" }],
    topics: [],
  };
  const saved = keepOutOfScope(library, changed, chemScope);
  assert.equal(saved.topics.some((item) => item.id === "t-bio"), true, "biology topic must survive a chemistry change");
  assert.equal(saved.broadTopics.some((item) => item.id === "b-bio"), true);
  assert.equal(saved.topics.some((item) => item.id === "t-chem"), false, "the chemistry topic was removed by the change");
});

test("empty state: no active subject, or a subject with no records, shows empty lists", () => {
  assert.deepEqual(scopeLibrary(library, { activeId: null, legacyId: null }), EMPTY_TOPIC_LIBRARY);
  const empty = scopeLibrary(library, { activeId: "physics", legacyId: "bio" });
  assert.deepEqual(empty, EMPTY_TOPIC_LIBRARY);
  assert.deepEqual(topicsFor(empty, "b-bio"), []);
});

test("error path: a bad stored value falls back to an empty library instead of throwing", () => {
  assert.deepEqual(sanitizeLibrary(null), EMPTY_TOPIC_LIBRARY);
  assert.deepEqual(sanitizeLibrary("not a library"), EMPTY_TOPIC_LIBRARY);
  assert.equal(findBroadTopic(library, undefined), undefined);
  assert.equal(findBroadTopic(library, "missing"), undefined);
});

test("daily date is the server's calendar date as padded YYYY-MM-DD", () => {
  assert.equal(dailyDate(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(dailyDate(new Date(2026, 11, 27, 0, 1)), "2026-12-27");
});
