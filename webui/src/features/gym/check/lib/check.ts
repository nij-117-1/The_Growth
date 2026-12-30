/** Pure rules of the Brain check-in: fresh items at a fixed difficulty, scoring and comparison. */
import { deduction, matrix, sequence } from "../../think/lib/logic";
import { createRng } from "../../think/lib/rng";
import type { Question } from "../../think/lib/types";

export const WORD_COUNT = 12;
export const WORD_MS = 2000;
export const DIGIT_MS = 1000;
export const SPAN_START = 3;
export const SPAN_MAX = 12;
export const SPAN_MISSES = 2;
export const SPEED_SECONDS = 60;
export const PRACTICE_ITEMS = 8;
export const SYMBOL_COUNT = 9;
export const SPEED_MAX = 300;
export const REASONING_LEVEL = 3;
export const REASONING_ITEMS = 6;
export const HISTORY_LIMIT = 500;

/** Common, concrete, short nouns, so every list is about as hard as the last. */
export const WORDS = (
  "apple river chair garden pencil window bridge candle forest button ladder mirror " +
  "basket planet rabbit hammer island jacket kettle lemon market needle orange pillow " +
  "rocket saddle table violin wallet anchor barrel camera desert engine feather guitar " +
  "helmet insect jungle kitten lantern magnet napkin ocean parrot quilt ribbon shovel " +
  "tunnel turtle village wagon yogurt zipper bottle carpet donkey eagle flower glove " +
  "harbor igloo jigsaw key lamp meadow nest onion paddle radio sofa tiger " +
  "umbrella vase whistle bucket cabin drum envelope fence goat hat ink jar " +
  "kite leaf mango nail owl piano queen rope spoon train clock dolphin " +
  "farmer grape hill ice judge knife lion moon newspaper olive pepper road " +
  "school tent uncle violet water box cloud door egg fish gate horse"
).split(" ");

export const wordList = (seed: number) => createRng(seed).shuffle(WORDS).slice(0, WORD_COUNT);

/** How many of the shown words were typed. Case, order, repeats and a plural "s" do not matter. */
export function scoreRecall(list: readonly string[], typed: string): number {
  const entered = new Set(typed.toLowerCase().split(/[^a-z]+/).filter(Boolean));
  return list.filter((word) => entered.has(word) || entered.has(`${word}s`) || entered.has(`${word}es`)).length;
}

/** Digits with no digit twice in a row. */
export function digitRun(seed: number, length: number): string {
  const rng = createRng(seed);
  let run = "";
  while (run.length < length) {
    const digit = String(rng.int(0, 9));
    if (!run.endsWith(digit)) run += digit;
  }
  return run;
}

export interface SpanState {
  length: number;
  misses: number;
  /** Longest length repeated correctly. */
  best: number;
  done: boolean;
}

export const spanStart: SpanState = { length: SPAN_START, misses: 0, best: 0, done: false };

export function spanStep(state: SpanState, correct: boolean): SpanState {
  if (correct) {
    const done = state.length >= SPAN_MAX;
    return { ...state, best: state.length, length: done ? state.length : state.length + 1, done };
  }
  const misses = state.misses + 1;
  return { ...state, misses, done: misses >= SPAN_MISSES };
}

/** `order[n]` is the symbol paired with number n + 1; `items` are the symbols to answer. */
export function speedRound(seed: number, count = SPEED_MAX) {
  const rng = createRng(seed);
  const symbols = Array.from({ length: SYMBOL_COUNT }, (_, i) => i);
  const order = rng.shuffle(symbols);
  const items: number[] = [];
  while (items.length < count) {
    const next = rng.pick(symbols);
    if (next !== items[items.length - 1]) items.push(next);
  }
  return { order, items };
}

export function reasoningItems(seed: number): Question[] {
  const makers = [sequence, matrix, deduction];
  return Array.from({ length: REASONING_ITEMS }, (_, i) =>
    makers[i % makers.length](createRng(seed + i * 7919), REASONING_LEVEL),
  );
}

export interface Tally {
  correct: number;
  total: number;
}

/** A skipped part is null. For speed, `total` is the number attempted. */
export interface Scores {
  words: Tally | null;
  span: number | null;
  speed: Tally | null;
  reasoning: Tally | null;
}

export interface CheckResult extends Scores {
  id: string;
  /** ISO time, set on the server. */
  at: string;
}

export const METRICS = [
  { key: "words", title: "Word recall", unit: "words remembered" },
  { key: "span", title: "Digit span", unit: "digits in order" },
  { key: "speed", title: "Matching speed", unit: `correct in ${SPEED_SECONDS} seconds` },
  { key: "reasoning", title: "Reasoning", unit: "items right" },
] as const;
export type Metric = (typeof METRICS)[number]["key"];

export const valueOf = (result: Scores, metric: Metric): number | null =>
  metric === "span" ? result.span : (result[metric]?.correct ?? null);

export function describeScore(result: Scores, metric: Metric): string {
  if (metric === "span") return result.span === null ? "Skipped" : `${result.span} digits`;
  const tally = result[metric];
  if (!tally) return "Skipped";
  if (metric !== "speed") return `${tally.correct} of ${tally.total}`;
  const accuracy = tally.total ? Math.round((tally.correct / tally.total) * 100) : 0;
  return `${tally.correct} correct, ${accuracy}% accuracy`;
}

/** Latest score of a part against the first and the previous check-in that included it. */
export function compare(history: readonly CheckResult[], metric: Metric) {
  const values = history.flatMap((r) => valueOf(r, metric) ?? []);
  const latest = history.length ? valueOf(history[history.length - 1], metric) : null;
  if (latest === null || values.length < 2) return { fromFirst: null, fromPrevious: null };
  return { fromFirst: latest - values[0], fromPrevious: latest - values[values.length - 2] };
}

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "no change");

/** Suggested gap before the next check-in. A suggestion, not a streak to keep. */
export const REPEAT_DAYS = 30;

/** The most each part can score, so trend bars show how far a score is from the top. */
export const CEILING: Record<Metric, number> = {
  words: WORD_COUNT,
  span: SPAN_MAX,
  speed: SPEED_MAX,
  reasoning: REASONING_ITEMS,
};

/** The last `limit` scores of one part, oldest first. Skipped parts are left out. */
export function trendOf(history: readonly CheckResult[], metric: Metric, limit = 8) {
  return history
    .flatMap((r) => {
      const value = valueOf(r, metric);
      return value === null ? [] : [{ value, at: r.at }];
    })
    .slice(-limit);
}

/** ISO time about a month after a check-in. */
export function suggestedNext(lastAt: string): string {
  return new Date(Date.parse(lastAt) + REPEAT_DAYS * 86_400_000).toISOString();
}

const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

function tally(value: unknown, max: number): Tally | null {
  if (!value || typeof value !== "object") return null;
  const { correct, total } = value as Record<string, unknown>;
  return isCount(total, max) && isCount(correct, total) ? { correct, total } : null;
}

/** Keeps well-formed results, oldest first. */
export function normalizeResults(value: unknown): CheckResult[] {
  if (!Array.isArray(value)) return [];
  const results: CheckResult[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== "string" || typeof raw.at !== "string" || !Number.isFinite(Date.parse(raw.at))) continue;
    results.push({
      id: raw.id,
      at: raw.at,
      words: tally(raw.words, WORD_COUNT),
      span: isCount(raw.span, SPAN_MAX) ? raw.span : null,
      speed: tally(raw.speed, SPEED_MAX),
      reasoning: tally(raw.reasoning, REASONING_ITEMS),
    });
  }
  return results.sort((a, b) => a.at.localeCompare(b.at)).slice(-HISTORY_LIMIT);
}
