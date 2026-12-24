// src/features/learning/memory/lib/today.ts
/**
 * Pure rules for the Memory "Today" view. It reads the results of the two existing schedulers
 * (saved sets and quiz questions) and picks one primary action. It does not schedule anything.
 */

export interface TodayInput {
  /** Saved sets in the revision due queue (after the daily new-set limit). */
  setsDue: number;
  setsTotal: number;
  nextSetDueAt: string | null;
  questionsDue: number;
  questionsTotal: number;
  nextQuestionDueAt: string | null;
}

export type TodayAction = "review-sets" | "quiz" | "create" | "caught-up";

export interface TodayPlan {
  /** Saved sets first when both are due: they are ordered by how overdue they are. */
  primary: TodayAction;
  /** The other kind of due work, offered as a secondary action. */
  secondary: "quiz" | null;
  totalDue: number;
  /** Earliest time something comes due again, when nothing is due now. */
  nextDueAt: string | null;
}

function earliest(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a) <= Date.parse(b) ? a : b;
}

export function planToday(input: TodayInput): TodayPlan {
  const { setsDue, questionsDue } = input;
  const totalDue = setsDue + questionsDue;
  const empty = input.setsTotal === 0 && input.questionsTotal === 0;
  const primary: TodayAction = setsDue > 0 ? "review-sets" : questionsDue > 0 ? "quiz" : empty ? "create" : "caught-up";
  return {
    primary,
    secondary: setsDue > 0 && questionsDue > 0 ? "quiz" : null,
    totalDue,
    nextDueAt: totalDue > 0 ? null : earliest(input.nextSetDueAt, input.nextQuestionDueAt),
  };
}
