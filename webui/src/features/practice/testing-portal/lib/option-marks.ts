// src/features/practice/testing-portal/lib/option-marks.ts
/**
 * Works out what to show next to each option of a solved MCQ: the correct one, and the user's own
 * pick when it was wrong. Pure, so it can be tested in plain Node. Returns null before a result exists.
 */

export type OptionMark = "correct" | "wrong-pick";

export interface SolvedChoices {
  correct_option: string;
  user_choice: string;
}

export function optionMark(letter: string, solved: SolvedChoices | null | undefined): OptionMark | null {
  if (!solved || !solved.correct_option) return null;
  if (letter === solved.correct_option) return "correct";
  if (solved.user_choice && letter === solved.user_choice) return "wrong-pick";
  return null;
}

/** Short words for screen readers and the visible chip. */
export const OPTION_MARK_LABEL: Record<OptionMark, string> = {
  correct: "Correct answer",
  "wrong-pick": "Your pick, not correct",
};
