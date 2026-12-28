/**
 * Seeded shuffle and paging for the apps board. Pure, so it runs in plain Node (see shuffle.test.ts).
 * The same seed always gives the same order, so a page does not reorder while the person is reading it.
 */

/** A small seeded random generator (mulberry32). Returns numbers in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns a new array in a random order for this seed. The input is not changed. */
export function shuffleBySeed<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const random = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A fresh seed for a new order. Call it on the server or in an event handler, not during render. */
export function newSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

/** One page of a list. Page numbers are clamped, so a page that no longer exists shows the last one. */
export function pageOf<T>(items: readonly T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return {
    pages,
    current,
    items: items.slice(start, start + size),
    /** The first and last item shown, counted from 1. Both are 0 when the list is empty. */
    from: items.length ? start + 1 : 0,
    to: Math.min(start + size, items.length),
  };
}
