// src/features/utilities/rss/lib/read-state.ts
/**
 * Pure helpers for read tracking in the RSS Viewer. An article is identified by
 * its feed id and guid. Read keys are stored as a plain list, newest last, and
 * capped so one user's file cannot grow without limit. Safe on client and server.
 */

/** Most read articles kept per user; older keys drop off first. */
export const READ_LIMIT = 2000;

/** Longest key accepted from storage or the client. */
export const MAX_KEY_LENGTH = 1000;

/** The stable key for one article. Long guids are cut so keys stay within MAX_KEY_LENGTH. */
export function itemKey(item: { feedId: string; guid: string }): string {
  return `${item.feedId}|${item.guid.slice(0, 800)}`;
}

/** Keeps only usable string keys from a value read from storage. */
export function normalizeReadKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (key): key is string => typeof key === "string" && key.length > 0 && key.length <= MAX_KEY_LENGTH
  );
}

/**
 * Adds keys to the read list. A key already present moves to the end (it is the
 * newest read), duplicates in `incoming` are ignored, and the result keeps at most
 * `limit` keys.
 */
export function addReadKeys(current: string[], incoming: string[], limit: number = READ_LIMIT): string[] {
  const fresh = Array.from(new Set(incoming));
  const freshSet = new Set(fresh);
  return [...current.filter((key) => !freshSet.has(key)), ...fresh].slice(-limit);
}
