// src/features/learning/projects/lib/title.ts
/**
 * Client-safe helpers for comparing project titles. Used to skip duplicates
 * when saving and to exclude already-suggested titles from the next request.
 */

/** Lower-cased, trimmed key so "Todo App" and "todo app " count as the same project. */
export function titleKey(title: string): string {
  return title.trim().toLowerCase();
}
