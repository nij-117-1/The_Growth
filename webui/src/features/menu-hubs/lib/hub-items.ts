// src/features/menu-hubs/lib/hub-items.ts
/**
 * Pure logic for the menu hubs (Practice, Tools, Utilities, General, Personal): finding an app by
 * words, and remembering the apps opened from a hub. Client-safe, no React, so it runs under node:test.
 */

/** The fields a hub search reads. Items carry more (icons), but only these matter here. */
export interface SearchableHubItem {
  title: string;
  description: string;
  keywords?: string;
}

/** How many recent apps a hub remembers and shows. */
export const RECENT_MAX = 3;

/** Splits a query into lower-case words. */
export function queryWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/** Every word must appear somewhere in the app's title, description, group name, or keywords. */
export function matchesHubItem(item: SearchableHubItem, groupLabel: string, words: string[]): boolean {
  if (words.length === 0) return true;
  const text = `${item.title} ${item.description} ${groupLabel} ${item.keywords ?? ""}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

/** A count with its noun, for example "1 app", "3 tools". `plural` defaults to the noun plus "s". */
export function countLabel(count: number, noun: string, plural = `${noun}s`): string {
  return `${count} ${count === 1 ? noun : plural}`;
}

/** Recent hrefs are stored as a JSON array. Anything else in storage is ignored, never thrown. */
export function parseRecent(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is string => typeof item === "string" && item.startsWith("/")).slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}

/** Puts an href first, removes its older copy, and keeps the newest few. */
export function rememberRecent(raw: string, href: string): string[] {
  return [href, ...parseRecent(raw).filter((item) => item !== href)].slice(0, RECENT_MAX);
}

/** The recent hrefs that belong to this hub's apps, in the order they were opened. */
export function recentItems<T extends { href: string }>(items: T[], recentHrefs: string[]): T[] {
  const byHref = new Map(items.map((item) => [item.href, item]));
  return recentHrefs.map((href) => byHref.get(href)).filter((item): item is T => Boolean(item));
}
