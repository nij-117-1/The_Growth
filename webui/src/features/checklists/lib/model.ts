/**
 * The shape of a person's checklists and the rules that read it. Pure: no server imports, so it runs in plain Node.
 *
 * A checklist has sections. A section holds its own items and subsections. A subsection holds items only.
 * "Start again" unticks every item, keeps the shape, and counts a finished run.
 */

export const LIMITS = {
  lists: 20,
  sections: 30,
  subsections: 10,
  itemsPerGroup: 100,
  titleLength: 80,
  labelLength: 160,
} as const;

export interface Item {
  id: string;
  label: string;
  done: boolean;
}

export interface Subsection {
  id: string;
  title: string;
  items: Item[];
}

export interface Section {
  id: string;
  title: string;
  items: Item[];
  subsections: Subsection[];
}

export interface Checklist {
  id: string;
  title: string;
  /** Changes on start again, so one finished run counts once in the activity log. */
  run: string;
  /** How many runs were finished and started again. */
  finished: number;
  sections: Section[];
}

export interface ChecklistStore {
  lists: Checklist[];
}

/** An item with the path of headings above it, for "Next up". */
export interface Place {
  item: Item;
  path: string[];
}

export interface Count {
  done: number;
  total: number;
}

/** Every item in display order: each section's own items, then its subsections' items. */
export function flatItems(list: Checklist): Place[] {
  return list.sections.flatMap((section) => [
    ...section.items.map((item) => ({ item, path: [section.title] })),
    ...section.subsections.flatMap((sub) => sub.items.map((item) => ({ item, path: [section.title, sub.title] }))),
  ]);
}

export function countOf(items: Item[]): Count {
  return { done: items.filter((i) => i.done).length, total: items.length };
}

export function listCount(list: Checklist): Count {
  const places = flatItems(list);
  return { done: places.filter((p) => p.item.done).length, total: places.length };
}

/** A checklist is complete when it has at least one item and every item is done. */
export function isComplete(list: Checklist): boolean {
  const { done, total } = listCount(list);
  return total > 0 && done === total;
}

/** The first item not yet done, in display order. */
export function nextPlace(list: Checklist): Place | undefined {
  return flatItems(list).find((p) => !p.item.done);
}
