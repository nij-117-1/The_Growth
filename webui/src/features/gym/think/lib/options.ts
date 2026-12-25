/** Builds the answer list: the correct one plus distinct wrong ones, shuffled. */
import type { Rng } from "./rng";

export function choose<T>(rng: Rng, correct: T, wrong: readonly T[], key: (item: T) => string, count = 4) {
  const seen = new Set([key(correct)]);
  const others: T[] = [];
  for (const item of wrong) {
    if (others.length === count - 1) break;
    if (seen.has(key(item))) continue;
    seen.add(key(item));
    others.push(item);
  }
  const list = rng.shuffle([correct, ...others]);
  return { list, answer: list.indexOf(correct) };
}

/** Number options near the answer, never negative. */
export function numberOptions(rng: Rng, correct: number, likely: number[] = []) {
  const near = rng.shuffle([1, -1, 2, -2, 10, -10, 3, -3]).map((d) => correct + d);
  const { list, answer } = choose(rng, correct, [...likely, ...near].filter((n) => n >= 0), String);
  return { options: list.map((n) => ({ text: String(n) })), answer };
}
