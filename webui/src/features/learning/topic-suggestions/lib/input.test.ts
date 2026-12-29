// src/features/learning/topic-suggestions/lib/input.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORY_LIMIT, TOPIC_FORM_DEFAULTS, TOPIC_LIMITS } from "../options";
import type { TopicFormValues } from "../types";
import { buildTopicInput } from "./input";

const VALID: TopicFormValues = {
  broaderTopic: "  Networking  ",
  specificInterest: "  routing  ",
  learnedBefore: "  I know IP addresses  ",
  customUserInput: "  focus on labs  ",
  topicLevel: "Beginner",
};

test("happy path: values are trimmed and passed through with the seed", () => {
  const input = buildTopicInput(VALID, "Alpha\nBeta", "seed-1");

  assert.deepEqual(input, {
    broaderTopic: "Networking",
    specificInterest: "routing",
    learnedBefore: "I know IP addresses",
    previousSuggestions: "Alpha\nBeta",
    customUserInput: "focus on labs",
    topicLevel: "Beginner",
    seedUuid: "seed-1",
  });
});

test("empty state: optional fields become undefined when blank", () => {
  const input = buildTopicInput({ ...TOPIC_FORM_DEFAULTS, broaderTopic: "Cooking", specificInterest: "   " }, "  \n \n", "s");

  assert.equal(input.broaderTopic, "Cooking");
  assert.equal(input.specificInterest, undefined);
  assert.equal(input.learnedBefore, undefined);
  assert.equal(input.previousSuggestions, undefined);
  assert.equal(input.customUserInput, undefined);
  assert.equal(input.topicLevel, "Intermediate");
});

test("history lines are trimmed and blank lines are dropped", () => {
  const input = buildTopicInput(VALID, "  Alpha  \n\n   \nBeta\n", "s");

  assert.equal(input.previousSuggestions, "Alpha\nBeta");
});

test("required field errors, including a blank broad topic", () => {
  assert.throws(() => buildTopicInput({ ...VALID, broaderTopic: "   " }, "", "s"), {
    message: "Broader topic is required.",
  });
  assert.throws(() => buildTopicInput({ ...VALID, broaderTopic: "" }, "", "s"), {
    message: "Broader topic is required.",
  });
});

test("boundary: a field exactly at its limit is accepted, one over is rejected", () => {
  const atLimit = "a".repeat(TOPIC_LIMITS.broaderTopic);
  assert.equal(buildTopicInput({ ...VALID, broaderTopic: atLimit }, "", "s").broaderTopic, atLimit);

  assert.throws(() => buildTopicInput({ ...VALID, broaderTopic: atLimit + "a" }, "", "s"), {
    message: `Broader topic must be ${TOPIC_LIMITS.broaderTopic} characters or fewer.`,
  });
  assert.throws(() => buildTopicInput({ ...VALID, specificInterest: "b".repeat(TOPIC_LIMITS.specificInterest + 1) }, "", "s"), {
    message: `Specific interest must be ${TOPIC_LIMITS.specificInterest} characters or fewer.`,
  });
  assert.throws(() => buildTopicInput({ ...VALID, customUserInput: "c".repeat(TOPIC_LIMITS.customUserInput + 1) }, "", "s"), {
    message: `Custom input must be ${TOPIC_LIMITS.customUserInput} characters or fewer.`,
  });
  assert.throws(() => buildTopicInput({ ...VALID, learnedBefore: "d".repeat(TOPIC_LIMITS.learnedBefore + 1) }, "", "s"), {
    message: `Background knowledge must be ${TOPIC_LIMITS.learnedBefore} characters or fewer.`,
  });
});

test("boundary: history over the history limit is rejected", () => {
  const long = "x".repeat(HISTORY_LIMIT + 1);
  assert.throws(() => buildTopicInput(VALID, long, "s"), {
    message: `Topics already on your list must be ${HISTORY_LIMIT} characters or fewer.`,
  });
});

test("invalid input: an unknown topic level is rejected", () => {
  for (const level of ["beginner", "Expert", ""]) {
    assert.throws(() => buildTopicInput({ ...VALID, topicLevel: level as TopicFormValues["topicLevel"] }, "", "s"), {
      message: "Topic level must be one of: Beginner, Intermediate, Advanced.",
    });
  }
});
