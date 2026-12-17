// src/features/learning/topic-suggestions/lib/normalize.ts
/** Reads the saved list, the browser draft, and model output. Every value is checked before use. */
import type { SavedTopic, TopicCandidate, TopicFormValues, TopicLevel, TopicRecommendation } from "../types";
import { TOPIC_FORM_DEFAULTS, TOPIC_LEVELS, TOPIC_LIMITS } from "../options";
import { isRecord, listOf, textOf } from "./text";

function textOr(value: unknown, fallback: string, max = Number.POSITIVE_INFINITY): string {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

export function toRecommendation(raw: unknown): TopicRecommendation | null {
  if (!isRecord(raw)) return null;
  const topicName = textOf(raw.topicName);
  if (!topicName) return null;
  return { topicName, reason: textOf(raw.reason) };
}

/** Model output: keeps only entries with a topic name. */
export function normalizeRecommendations(raw: unknown): TopicRecommendation[] {
  const record = isRecord(raw) ? raw : {};
  return listOf(record.recommendations).flatMap((item) => {
    const topic = toRecommendation(item);
    return topic ? [topic] : [];
  });
}

export function normalizeList(raw: unknown): SavedTopic[] {
  return listOf(raw).flatMap((item) => {
    if (!isRecord(item)) return [];
    const topic = toRecommendation(item);
    const id = textOf(item.id);
    if (!topic || !id) return [];
    const masterSubjectId = textOf(item.masterSubjectId);
    return [{ ...topic, id, done: item.done === true, addedAt: textOf(item.addedAt), ...(masterSubjectId ? { masterSubjectId } : {}) }];
  });
}

export function normalizeDraft(raw: unknown): { form: TopicFormValues; batch: TopicCandidate[] | null } {
  const saved = isRecord(raw) && isRecord(raw.form) ? raw.form : {};
  const level = textOr(saved.topicLevel, TOPIC_FORM_DEFAULTS.topicLevel);
  const batch = isRecord(raw)
    ? listOf(raw.batch).flatMap((item) => {
        const topic = toRecommendation(item);
        return topic ? [{ ...topic, kept: isRecord(item) && item.kept === true }] : [];
      })
    : [];

  return {
    form: {
      broaderTopic: textOr(saved.broaderTopic, TOPIC_FORM_DEFAULTS.broaderTopic, TOPIC_LIMITS.broaderTopic),
      specificInterest: textOr(saved.specificInterest, TOPIC_FORM_DEFAULTS.specificInterest, TOPIC_LIMITS.specificInterest),
      learnedBefore: textOr(saved.learnedBefore, TOPIC_FORM_DEFAULTS.learnedBefore, TOPIC_LIMITS.learnedBefore),
      customUserInput: textOr(saved.customUserInput, TOPIC_FORM_DEFAULTS.customUserInput, TOPIC_LIMITS.customUserInput),
      topicLevel: (TOPIC_LEVELS as readonly string[]).includes(level) ? (level as TopicLevel) : TOPIC_FORM_DEFAULTS.topicLevel,
    },
    batch: batch.length > 0 ? batch : null,
  };
}
