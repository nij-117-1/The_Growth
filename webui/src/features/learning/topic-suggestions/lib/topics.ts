// src/features/learning/topic-suggestions/lib/topics.ts
/**
 * Rules for the saved topic list: how suggested topics join it, and how ticks and removals change it.
 * Pure and client-safe.
 */
import type { AppendTopicsResult, SavedTopic, TopicContext, TopicRecommendation } from "../types";
import { HISTORY_LIMIT } from "../options";

/** Every topic already on the list, one per line, so the AI does not suggest them again. */
export function listHistory(topics: SavedTopic[], max = HISTORY_LIMIT): string {
  const names = topics.map((topic) => topic.topicName);
  let text = names.join("\n");
  while (text.length > max && names.length > 0) {
    names.shift();
    text = names.join("\n");
  }
  return text;
}

export function keyOf(name: string): string {
  return name.trim().toLowerCase();
}

/** Adds suggested topics to the end of the list. A name already on the list is skipped. */
export function appendTopics(
  list: SavedTopic[],
  candidates: TopicRecommendation[],
  ctx: TopicContext,
): AppendTopicsResult {
  const seen = new Set(list.map((topic) => keyOf(topic.topicName)));
  const fresh: SavedTopic[] = [];
  let skipped = 0;
  for (const candidate of candidates) {
    const key = keyOf(candidate.topicName);
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    fresh.push({ ...candidate, id: ctx.newId(), done: false, addedAt: ctx.now });
  }
  return { topics: [...list, ...fresh], added: fresh.length, skipped };
}

/** The suggested topics the user ticked, in their original order. */
export function pickTopics(candidates: TopicRecommendation[], selected: boolean[]): TopicRecommendation[] {
  return candidates.filter((_, index) => selected[index] === true);
}

export function toggleTopic(list: SavedTopic[], id: string): SavedTopic[] {
  return list.map((topic) => (topic.id === id ? { ...topic, done: !topic.done } : topic));
}

export function removeTopic(list: SavedTopic[], id: string): SavedTopic[] {
  return list.filter((topic) => topic.id !== id);
}

/** Replaces the reason of one saved topic. Other fields, including its ticks and id, are unchanged. */
export function updateReason(list: SavedTopic[], id: string, reason: string): SavedTopic[] {
  return list.map((topic) => (topic.id === id ? { ...topic, reason } : topic));
}

/** Drops every ticked topic and keeps the rest in order. */
export function clearDone(list: SavedTopic[]): SavedTopic[] {
  return list.filter((topic) => !topic.done);
}

export function describeAppend(added: number, skipped: number): string {
  if (added === 0) return "Those topics are already in your list.";
  const addedText = `Added ${added} topic${added === 1 ? "" : "s"} to your list.`;
  if (skipped === 0) return addedText;
  return `${addedText} ${skipped} ${skipped === 1 ? "was" : "were"} already there.`;
}
