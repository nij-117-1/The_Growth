// src/features/utilities/rss/lib/suggested-feeds.ts
/**
 * Feeds offered to a new reader. One tap follows one: the Viewer's empty state
 * and the Manager both use this list. Nothing is saved until the person taps.
 */
import type { RssFeedInput } from "../types";

export interface SuggestedFeed {
  label: string;
  url: string;
  category: string;
}

export const SUGGESTED_FEEDS: readonly SuggestedFeed[] = [
  { label: "Hacker News", url: "https://hnrss.org/frontpage", category: "Tech" },
  { label: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", category: "News" },
  { label: "NASA", url: "https://www.nasa.gov/feed/", category: "Science" },
];

/** The form values used when a suggestion is followed with one tap. */
export function suggestedFeedInput(suggestion: SuggestedFeed): RssFeedInput {
  return {
    name: suggestion.label,
    url: suggestion.url,
    category: suggestion.category,
    enabled: true,
    refreshIntervalMinutes: 60,
  };
}
