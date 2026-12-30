/**
 * Groups promises for the Promises screen: due for the weekly check first, then open,
 * then not kept, then kept. Pure logic, so it runs in plain Node tests.
 */
import { needsCheck, type Promised } from "../lib/model";

export type PromiseSection = "due" | "open" | "missed" | "kept";
export type PromiseGroups = Record<PromiseSection, Promised[]>;

export function sectionOf(item: Promised, today: string): PromiseSection {
  if (item.status === "kept") return "kept";
  if (item.status === "missed") return "missed";
  return needsCheck(item, today) ? "due" : "open";
}

export function groupPromises(items: readonly Promised[], today: string): PromiseGroups {
  const groups: PromiseGroups = { due: [], open: [], missed: [], kept: [] };
  for (const item of items) groups[sectionOf(item, today)].push(item);
  // Most overdue check first. The other groups keep the saved order (newest first).
  groups.due.sort((a, b) => a.checkedDay.localeCompare(b.checkedDay));
  return groups;
}

const LABELS: readonly [PromiseSection, string][] = [
  ["due", "to check"],
  ["open", "open"],
  ["missed", "not kept"],
  ["kept", "kept"],
];

/** Counts only, no score or streak, e.g. "1 to check · 2 open · 1 kept". Empty when nothing is saved. */
export function promiseSummary(groups: PromiseGroups): string {
  return LABELS.filter(([key]) => groups[key].length > 0)
    .map(([key, label]) => `${groups[key].length} ${label}`)
    .join(" · ");
}
