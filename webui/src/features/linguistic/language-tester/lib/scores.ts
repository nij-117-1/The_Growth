/**
 * Score history and the next step for the Multiple-Choice Test. Pure, so it can be tested in plain Node.
 * Scores are a suggestion from one short test, never a grade, so the wording stays soft.
 */
import { z } from "zod";
import { CefrLevelSchema, cefrLevels, type CefrLevel } from "../types";

export const SCORE_HISTORY_LIMIT = 10;
/** Share of correct answers at which a higher level is suggested. */
export const READY_RATIO = 0.8;

export const ScoreEntrySchema = z
  .object({
    id: z.string().min(1).max(2000),
    level: CefrLevelSchema,
    score: z.number().int().min(0),
    total: z.number().int().min(1),
    savedAt: z.string(),
  })
  .refine((entry) => entry.score <= entry.total, "The score cannot be more than the number of questions.");
export type ScoreEntry = z.infer<typeof ScoreEntrySchema>;

/** Counts answers by question position, the same keys the quiz saves. */
export function scoreOf(
  questions: readonly { correct: string }[],
  answers: Record<string, string>,
): { score: number; total: number } {
  const score = questions.filter((question, index) => answers[index] === question.correct).length;
  return { score, total: questions.length };
}

export function nextLevel(level: CefrLevel | undefined): CefrLevel | null {
  if (!level) return null;
  const index = cefrLevels.indexOf(level);
  return index >= 0 && index < cefrLevels.length - 1 ? cefrLevels[index + 1] : null;
}

export type NextStep =
  | { kind: "up"; level: CefrLevel }
  | { kind: "ready" }
  | { kind: "review"; missed: number };

export function nextStep(score: number, total: number, level: CefrLevel | undefined): NextStep {
  if (total > 0 && score / total < READY_RATIO) return { kind: "review", missed: total - score };
  const above = nextLevel(level);
  return above ? { kind: "up", level: above } : { kind: "ready" };
}

/** Reads the stored list. Entries that do not match are dropped, so damaged data never breaks the page. */
export function parseScores(raw: unknown): ScoreEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: ScoreEntry[] = [];
  for (const item of raw) {
    const parsed = ScoreEntrySchema.safeParse(item);
    if (parsed.success) entries.push(parsed.data);
    if (entries.length === SCORE_HISTORY_LIMIT) break;
  }
  return entries;
}

/** Newest first. A set that is checked again replaces its earlier score rather than adding a second row. */
export function upsertScore(entries: readonly ScoreEntry[], entry: ScoreEntry): ScoreEntry[] {
  return [entry, ...entries.filter((item) => item.id !== entry.id)].slice(0, SCORE_HISTORY_LIMIT);
}
