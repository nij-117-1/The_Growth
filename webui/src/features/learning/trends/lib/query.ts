// src/features/learning/trends/lib/query.ts
/**
 * Builds the search query from the topic the user typed. Pure, so it runs in plain Node tests.
 */

const LATEST_TERMS = "latest news";

/**
 * With latestOnly, adds "latest news" to the topic so the engine favours fresh news pieces.
 * A topic that already says "news" or "latest" is left alone, so the query does not repeat itself.
 */
export function buildNewsQuery(topic: string, latestOnly: boolean): string {
  const clean = topic.trim().replace(/\s+/g, " ");
  if (!latestOnly || /\b(news|latest)\b/i.test(clean)) return clean;
  return `${clean} ${LATEST_TERMS}`;
}
