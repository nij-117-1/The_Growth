/** Pure helpers for the admin user list: waiting accounts first, then a page at a time. */

export const USERS_PAGE_SIZE = 25;

/** Accounts waiting for approval come first. Otherwise the stored order is kept. */
export function orderForReview<T extends { status: string }>(users: readonly T[]): T[] {
  return [
    ...users.filter((user) => user.status === "pending"),
    ...users.filter((user) => user.status !== "pending"),
  ];
}

/** The first `shown` items, and how many are still hidden behind "Show more". */
export function firstPage<T>(items: readonly T[], shown: number): { items: T[]; remaining: number } {
  const count = Math.max(0, shown);
  return {
    items: items.slice(0, count),
    remaining: Math.max(0, items.length - count),
  };
}
