// src/features/learning/topic-suggestions/lib/input.ts
/**
 * Checks the suggest form and builds the model input. Lengths and level options match the form.
 * Pure and client-safe, so the same rules can be read by the UI.
 */
import { HISTORY_LIMIT, TOPIC_LEVELS, TOPIC_LIMITS } from "../options";
import type { TopicFormValues, TopicLevel } from "../types";

function requireText(value: string, label: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  if (trimmed.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return trimmed;
}

function optionalText(value: string, label: string, max: number): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return trimmed || undefined;
}

function requireLevel(value: string): TopicLevel {
  const match = TOPIC_LEVELS.find((level) => level === value);
  if (!match) throw new Error(`Topic level must be one of: ${TOPIC_LEVELS.join(", ")}.`);
  return match;
}

/** Newline-separated history, trimmed, or undefined when empty. Checked against the history limit. */
function optionalLines(value: string, label: string, max: number): string | undefined {
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const joined = lines.join("\n");
  if (joined.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return joined || undefined;
}

export function buildTopicInput(values: TopicFormValues, previousTopics: string, seedUuid: string) {
  return {
    broaderTopic: requireText(values.broaderTopic, "Broader topic", TOPIC_LIMITS.broaderTopic),
    specificInterest: optionalText(values.specificInterest, "Specific interest", TOPIC_LIMITS.specificInterest),
    learnedBefore: optionalText(values.learnedBefore, "Background knowledge", TOPIC_LIMITS.learnedBefore),
    previousSuggestions: optionalLines(previousTopics, "Topics already on your list", HISTORY_LIMIT),
    customUserInput: optionalText(values.customUserInput, "Custom input", TOPIC_LIMITS.customUserInput),
    topicLevel: requireLevel(values.topicLevel),
    seedUuid,
  };
}
