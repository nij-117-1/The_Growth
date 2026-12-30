// src/features/learning/one-percent/lib/journey.ts
/**
 * Where a path stands in the four steps (answers, coach, plan, daily practice) and what to do
 * next. Pure: callers count the learner's messages, plan versions and practice days, so it runs
 * in plain Node and needs no clock.
 */

export type JourneyStepId = "answers" | "coach" | "plan" | "practice";

export interface JourneyInput {
  /** Messages the learner has sent to the coach. */
  learnerMessages: number;
  /** True once at least one plan version is saved. */
  hasPlan: boolean;
  /** Days the learner marked the daily action as done. */
  practiceDays: number;
}

export interface JourneyStep {
  id: JourneyStepId;
  label: string;
  done: boolean;
  /** The first step not yet done. Once everything is done, the practice step stays current. */
  current: boolean;
}

export interface Journey {
  steps: JourneyStep[];
  /** One plain sentence: the next thing to do. */
  next: string;
}

const LABELS: Record<JourneyStepId, string> = {
  answers: "Answers",
  coach: "Talk with the coach",
  plan: "Your plan",
  practice: "Daily practice",
};

const NEXT: Record<JourneyStepId, string> = {
  answers: "Your answers are saved. Talk with the coach next.",
  coach: "Answer the coach's questions in the chat. When it says you are ready, build your plan.",
  plan: "Build your plan. It takes about a minute, and you can edit any part afterwards.",
  practice: "Do today's 20 to 30 minute action, then tap the check-in.",
};

const KEEP_GOING = "Keep going. Tick off today's practice each day.";

export function journeyFor(input: JourneyInput): Journey {
  const done: Record<JourneyStepId, boolean> = {
    // The answers are saved before a path exists, so this step is always done.
    answers: true,
    coach: input.learnerMessages > 0,
    plan: input.hasPlan,
    practice: input.practiceDays > 0,
  };
  const order: JourneyStepId[] = ["answers", "coach", "plan", "practice"];
  const firstOpen = order.find((id) => !done[id]);
  const current: JourneyStepId = firstOpen ?? "practice";
  const steps = order.map((id) => ({
    id,
    label: LABELS[id],
    done: done[id],
    current: id === current,
  }));
  const next = firstOpen ? NEXT[firstOpen] : KEEP_GOING;
  return { steps, next };
}
