// src/features/learning/topic-suggestions/lib/next.ts
/** Pure helpers for the "Up next" card and the progress line. No storage or React here. */
import type { SavedTopic } from "../types";

/**
 * The topic to study now: the oldest topic that is not done yet. The list is a queue, so the
 * topic waiting longest comes first. Returns null when everything is ticked or the list is empty.
 */
export function nextUp(topics: SavedTopic[]): SavedTopic | null {
  let best: SavedTopic | null = null;
  for (const topic of topics) {
    if (topic.done) continue;
    if (best === null || topic.addedAt.localeCompare(best.addedAt) < 0) best = topic;
  }
  return best;
}

export interface TopicProgress {
  total: number;
  done: number;
  /** 0 to 100, rounded down. 0 for an empty list. */
  percent: number;
}

export function topicProgress(topics: SavedTopic[]): TopicProgress {
  const total = topics.length;
  const done = topics.filter((topic) => topic.done).length;
  const percent = total === 0 ? 0 : Math.floor((done / total) * 100);
  return { total, done, percent };
}
