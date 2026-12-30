/**
 * The bias record: answered rounds, the tally per bias and what to practise next. Pure, so it runs in
 * the browser, on the server and in plain Node tests.
 */
import { z } from "zod";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { TargetBiasSchema, targetBiases, type TargetBias } from "../types";

export const MAX_ROUNDS = 100;
export const MAX_ANSWER = 2000;

export const sureness = ["guess", "fairly", "certain"] as const;
export const surenessLabel: Record<(typeof sureness)[number], string> = {
  guess: "A guess",
  fairly: "Fairly sure",
  certain: "Certain",
};

export const biasLabel: Record<TargetBias, string> = {
  anchoring: "Anchoring",
  availability: "Availability",
  confirmation: "Confirmation",
  sunk_cost: "Sunk cost",
  framing: "Framing",
};

const text = z.string().max(8000);

export const BiasRoundSchema = z.object({
  id: z.string().min(1).max(64),
  at: z.string().max(40),
  interest: z.string().max(200),
  source: z.enum(["ai", "example"]),
  target_bias: TargetBiasSchema,
  scenario_setup: text,
  intuitive_trap: text,
  rational_analysis: text,
  real_world_application: text,
  answer: z.string().max(MAX_ANSWER),
  sure: z.enum(sureness).nullable(),
  /** The bias the person named before the reveal. Null when they were not asked or did not say. */
  guess: TargetBiasSchema.nullable(),
  /** Their own verdict after the reveal. Null until they give one. */
  caught: z.boolean().nullable(),
});
export type BiasRound = z.infer<typeof BiasRoundSchema>;
export type StoredRound = BiasRound & { masterSubjectId?: string | null };

export interface Tally {
  bias: TargetBias;
  rounds: number;
  /** Rounds with a verdict. */
  judged: number;
  sawThrough: number;
}

export function tallyByBias(rounds: readonly BiasRound[]): Tally[] {
  return targetBiases.map((bias) => {
    const mine = rounds.filter((round) => round.target_bias === bias);
    return {
      bias,
      rounds: mine.length,
      judged: mine.filter((round) => round.caught !== null).length,
      sawThrough: mine.filter((round) => round.caught === false).length,
    };
  });
}

/**
 * The bias worth practising next: first one never tried, otherwise the one seen through least often.
 * Null before the first round, so a new person is not told what to do.
 */
export function suggestNext(rounds: readonly BiasRound[]): TargetBias | null {
  if (rounds.length === 0) return null;
  const tally = tallyByBias(rounds);
  const untried = tally.find((item) => item.rounds === 0);
  if (untried) return untried.bias;
  const rate = (item: Tally) => (item.judged === 0 ? 0 : item.sawThrough / item.judged);
  return [...tally].sort((a, b) => rate(a) - rate(b) || a.rounds - b.rounds)[0].bias;
}

/**
 * Rounds of the active subject. Someone with no subject yet sees their untagged rounds, which then
 * belong to the first subject they create.
 */
export function inRecordScope(round: StoredRound, scope: MasterSubjectScope): boolean {
  return scope.activeId === null ? !round.masterSubjectId : inMasterSubjectScope(round, scope);
}

/**
 * Adds or replaces one round for a subject, newest first. Rounds of other subjects are never touched,
 * and only this subject's rounds count towards the cap.
 */
export function upsertRound(
  all: readonly StoredRound[],
  round: StoredRound,
  inScope: (record: StoredRound) => boolean,
): StoredRound[] {
  const index = all.findIndex((item) => item.id === round.id && inScope(item));
  if (index >= 0) {
    // The first save time and subject stay.
    return all.map((item, i) =>
      i === index ? { ...round, at: item.at, masterSubjectId: item.masterSubjectId } : item,
    );
  }
  let kept = 0;
  return [round, ...all].filter((item) => !inScope(item) || ++kept <= MAX_ROUNDS);
}
