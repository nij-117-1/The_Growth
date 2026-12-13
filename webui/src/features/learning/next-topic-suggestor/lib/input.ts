// src/features/learning/next-topic-suggestor/lib/input.ts
/** Checks the suggestion form and builds the model input. Pure and client-safe. */
import { isTopicLevel, LIMITS } from "../options";
import type { NextTopicFormValues } from "../types";

const NONE = "None";

function requireText(value: string, label: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  if (trimmed.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return trimmed;
}

function optionalText(value: string, fallback: string): string {
  return value.trim() || fallback;
}

export function buildNextTopicInput(values: NextTopicFormValues, seedUuid: string) {
  if (!isTopicLevel(values.topicLevel)) throw new Error("Choose a topic level.");

  const previous = values.previousSuggestions
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");

  return {
    broaderTopic: requireText(values.broaderTopic, "Broader topic", LIMITS.broaderTopic),
    specificInterest: optionalText(values.specificInterest, NONE),
    learnedBefore: requireText(values.learnedBefore, "Background knowledge", LIMITS.learnedBefore),
    previousSuggestions: previous || NONE,
    customUserInput: optionalText(values.customUserInput, NONE),
    topicLevel: values.topicLevel,
    seedUuid,
  };
}
