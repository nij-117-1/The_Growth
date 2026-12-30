/** Progress and results for one round of five questions. Pure. */

export interface Outcome {
  ok: boolean;
  /** The correct answer as written in the target language. */
  written: string;
  /** What the learner typed, as shown back to them. */
  typed: string;
}

export type Step = "right" | "wrong" | "current" | "todo";

/** One step per question in the round, in order. */
export function roundSteps(outcomes: readonly Outcome[], total: number, answering: boolean): Step[] {
  return Array.from({ length: total }, (_, index) => {
    const outcome = outcomes[index];
    if (outcome) return outcome.ok ? "right" : "wrong";
    return answering && index === outcomes.length ? "current" : "todo";
  });
}

export function roundRight(outcomes: readonly Outcome[]): number {
  return outcomes.filter((outcome) => outcome.ok).length;
}

/** The questions the learner got wrong, in the order asked. */
export function roundMisses(outcomes: readonly Outcome[]): Outcome[] {
  return outcomes.filter((outcome) => !outcome.ok);
}
