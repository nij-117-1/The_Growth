/** Where the learner is in one translation challenge: write, check, improve, then move on. Pure. */

export type ChallengeStep = 1 | 2 | 3;
export type ChallengeVerdict = "correct" | "close" | "incorrect";

export interface ChallengeFlowInput {
  /** The learner's answer as it is in the box. */
  attempt: string;
  /** The answer that was last checked, trimmed. Empty when nothing was checked yet. */
  checkedAttempt?: string;
  verdict?: ChallengeVerdict;
}

export interface ChallengeFlow {
  step: ChallengeStep;
  /** Which action is most useful now. */
  next: "write" | "check" | "improve" | "move-on";
  title: string;
  hint: string;
}

/** The three steps, in order, for the step strip. */
export const CHALLENGE_STEPS = ["Translate", "Check", "Improve"] as const;

export function challengeFlow({ attempt, checkedAttempt, verdict }: ChallengeFlowInput): ChallengeFlow {
  const current = attempt.trim();
  if (current === "") {
    return {
      step: 1,
      next: "write",
      title: "Write your translation",
      hint: "Use your own words. You can check it as many times as you like.",
    };
  }
  if (verdict === undefined || checkedAttempt !== current) {
    const changed = verdict !== undefined;
    return {
      step: 2,
      next: "check",
      title: changed ? "Your answer changed" : "Check your answer",
      hint: changed
        ? "Check it again to see corrections for this version."
        : "You get corrections, a verdict and a tip.",
    };
  }
  if (verdict === "correct") {
    return {
      step: 3,
      next: "move-on",
      title: "Correct. Ready for another?",
      hint: "Compare with the model answer, or start a new challenge.",
    };
  }
  return {
    step: 3,
    next: "improve",
    title: "Improve it and check again",
    hint: "Edit your answer using the notes, or look at the model answer.",
  };
}
