/** The self-check: built from the set and marked in code. Pure. */
import type { Situation, SituationLine } from "./situation";

export interface Question {
  line: SituationLine;
  /** "hear" plays the line first; "see" shows it, as on a sign. */
  mode: "hear" | "see";
  /** Meanings to choose from, one of them `line.meaning`. */
  options: string[];
}

const PLAN = [
  { group: "replies", mode: "hear", count: 2 },
  { group: "phrases", mode: "hear", count: 2 },
  { group: "signs", mode: "see", count: 1 },
  { group: "words", mode: "see", count: 1 },
] as const;

const OPTIONS = 4;
const fold = (text: string) => text.trim().toLocaleLowerCase();

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Meanings other than the answer, each once. */
function distinct(lines: readonly SituationLine[], answer: string): string[] {
  const seen = new Map(lines.map((item) => [fold(item.meaning), item.meaning]));
  seen.delete(fold(answer));
  return [...seen.values()];
}

export function buildQuiz(set: Situation, random: () => number = Math.random): Question[] {
  const all = [...set.words, ...set.phrases, ...set.replies, ...set.signs];
  return PLAN.flatMap(({ group, mode, count }) =>
    shuffle(set[group], random)
      .slice(0, count)
      .map((line) => {
        // Wrong choices come from the same group first, so length alone does not give it away.
        const near = shuffle(distinct(set[group], line.meaning), random);
        const taken = new Set(near.map(fold));
        const far = shuffle(distinct(all, line.meaning), random).filter((meaning) => !taken.has(fold(meaning)));
        const wrong = [...near, ...far].slice(0, OPTIONS - 1);
        return { line, mode, options: shuffle([line.meaning, ...wrong], random) };
      }),
  );
}
