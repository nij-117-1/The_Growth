/** Pure helper for the Page Manager: groups pages by category, categories A to Z. */

export interface PageGroup<T extends { category: string }> {
  category: string;
  pages: T[];
}

/** Keeps the input order inside each group. Empty input gives no groups. */
export function groupByCategory<T extends { category: string }>(pages: readonly T[]): PageGroup<T>[] {
  const byCategory = new Map<string, T[]>();
  for (const page of pages) {
    const group = byCategory.get(page.category);
    if (group) group.push(page);
    else byCategory.set(page.category, [page]);
  }
  return [...byCategory.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, items]) => ({ category, pages: items }));
}
