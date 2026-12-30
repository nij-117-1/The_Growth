// src/features/tools/recipe-finder/lib/food-list.ts
/**
 * Pure helpers for the food list: correcting what the model saw, and building one
 * shopping list across all recipes. No React, so they can be tested in plain Node.
 */

export const MAX_LIST_ITEMS = 40;
export const MAX_ITEM_CHARS = 80;

/** Adds one item. Ignores blanks, case-only duplicates, and anything past the list limit. */
export function addFoodItem(items: string[], raw: string): string[] {
  const item = raw.trim().replace(/\s+/g, " ").slice(0, MAX_ITEM_CHARS);
  if (!item || items.length >= MAX_LIST_ITEMS) return items;
  if (items.some((existing) => existing.toLowerCase() === item.toLowerCase())) return items;
  return [...items, item];
}

export function removeFoodItem(items: string[], index: number): string[] {
  return items.filter((_, position) => position !== index);
}

/** The text the search sends as "Food items I have (typed)". */
export function foodListText(items: string[]): string {
  return items.join(", ");
}

export interface ShoppingEntry {
  name: string;
  /** How many recipes list this item under "To buy". */
  count: number;
}

/** Items to buy across all recipes, merged case-insensitively, most-needed first. */
export function shoppingList(recipes: { missing_items: string[] }[]): ShoppingEntry[] {
  const byKey = new Map<string, ShoppingEntry>();
  for (const recipe of recipes) {
    const seenInRecipe = new Set<string>();
    for (const raw of recipe.missing_items) {
      const name = raw.trim().replace(/\s+/g, " ");
      const key = name.toLowerCase();
      if (!name || seenInRecipe.has(key)) continue;
      seenInRecipe.add(key);
      const entry = byKey.get(key);
      if (entry) entry.count += 1;
      else byKey.set(key, { name, count: 1 });
    }
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
