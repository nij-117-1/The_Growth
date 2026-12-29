// src/features/learning/topic-suggestions/lib/normalize.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_FORM_DEFAULTS, TOPIC_LIMITS } from "../options";
import { normalizeDraft, normalizeList, normalizeRecommendations, toRecommendation } from "./normalize";

const NOW = "2026-01-01T00:00:00.000Z";

test("model output: entries without a topic name are dropped, the rest keep their reason", () => {
  const raw = {
    recommendations: [
      { topicName: "  Cryptography  ", reason: " Next step " },
      { topicName: "   ", reason: "blank name" },
      { reason: "no name at all" },
      "not an object",
      null,
      { topicName: 42, reason: "wrong type" },
      { topicName: "Threat modelling" },
    ],
  };

  assert.deepEqual(normalizeRecommendations(raw), [
    { topicName: "Cryptography", reason: "Next step" },
    { topicName: "Threat modelling", reason: "" },
  ]);
});

test("empty and invalid model output gives an empty list", () => {
  for (const raw of [undefined, null, "text", [], {}, { recommendations: "nope" }, { recommendations: null }]) {
    assert.deepEqual(normalizeRecommendations(raw), []);
  }
});

test("toRecommendation rejects non-objects and nameless topics", () => {
  assert.equal(toRecommendation(null), null);
  assert.equal(toRecommendation(["Networking"]), null);
  assert.equal(toRecommendation({ reason: "x" }), null);
  assert.deepEqual(toRecommendation({ topicName: "Networking", reason: 5 }), { topicName: "Networking", reason: "" });
});

test("saved list: rows need a name and an id, and keep ticks and the subject tag", () => {
  const raw = [
    { id: "a", topicName: "Networking", reason: "Basics", done: true, addedAt: NOW, masterSubjectId: "subj-a" },
    { id: "b", topicName: "Cryptography", done: "yes", addedAt: NOW },
    { id: "", topicName: "No id" },
    { topicName: "Missing id" },
    { id: "c", reason: "No name" },
    "junk",
  ];

  assert.deepEqual(normalizeList(raw), [
    { id: "a", topicName: "Networking", reason: "Basics", done: true, addedAt: NOW, masterSubjectId: "subj-a" },
    { id: "b", topicName: "Cryptography", reason: "", done: false, addedAt: NOW },
  ]);
});

test("saved list: a list that is not an array reads as empty", () => {
  assert.deepEqual(normalizeList(undefined), []);
  assert.deepEqual(normalizeList({ id: "a", topicName: "x" }), []);
});

test("draft: missing or damaged draft gives the default form and no batch", () => {
  for (const raw of [undefined, null, "draft", { form: "oops", batch: "oops" }]) {
    const draft = normalizeDraft(raw);
    assert.deepEqual(draft.form, TOPIC_FORM_DEFAULTS);
    assert.equal(draft.batch, null);
  }
});

test("draft: an unknown level falls back to the default, and long text is cut to its limit", () => {
  const draft = normalizeDraft({
    form: {
      broaderTopic: "b".repeat(TOPIC_LIMITS.broaderTopic + 50),
      specificInterest: 7,
      topicLevel: "Expert",
    },
  });

  assert.equal(draft.form.broaderTopic.length, TOPIC_LIMITS.broaderTopic);
  assert.equal(draft.form.specificInterest, TOPIC_FORM_DEFAULTS.specificInterest);
  assert.equal(draft.form.topicLevel, "Intermediate");
});

test("draft: a valid level is kept and the batch keeps the kept flag", () => {
  const draft = normalizeDraft({
    form: { topicLevel: "Advanced", broaderTopic: "Networking" },
    batch: [
      { topicName: "Cryptography", reason: "Next", kept: true },
      { topicName: "Threat modelling", reason: "Same concepts" },
      { reason: "no name" },
    ],
  });

  assert.equal(draft.form.topicLevel, "Advanced");
  assert.equal(draft.form.broaderTopic, "Networking");
  assert.deepEqual(draft.batch, [
    { topicName: "Cryptography", reason: "Next", kept: true },
    { topicName: "Threat modelling", reason: "Same concepts", kept: false },
  ]);
});

test("draft: a batch with no valid entries is stored as null", () => {
  assert.equal(normalizeDraft({ batch: [{ reason: "x" }] }).batch, null);
});
