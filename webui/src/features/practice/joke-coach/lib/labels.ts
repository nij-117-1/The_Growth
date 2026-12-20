// src/features/practice/joke-coach/lib/labels.ts
/**
 * Turns a model enum value such as "all-ages" or "huge-laugh" into readable text ("All ages").
 * Pure, so it can be used in any mode without depending on the browser.
 */

export function humanize(value: string): string {
  const spaced = value.replace(/-/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
