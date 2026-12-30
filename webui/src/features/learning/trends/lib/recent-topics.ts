// src/features/learning/trends/lib/recent-topics.ts
/**
 * Picks the topics a person searched before, for one-tap chips on the Trends form. Pure, so it
 * runs in plain Node tests.
 */

/** Topics from saved entries, newest first, without repeats (case and spacing ignored). */
export function recentTopics(entries: ReadonlyArray<{ form: { topic: string } }>, limit: number): string[] {
  const seen = new Set<string>();
  const topics: string[] = [];
  for (const entry of entries) {
    const topic = entry.form.topic.trim().replace(/\s+/g, " ");
    const key = topic.toLowerCase();
    if (!topic || seen.has(key)) continue;
    seen.add(key);
    topics.push(topic);
    if (topics.length >= limit) break;
  }
  return topics;
}
