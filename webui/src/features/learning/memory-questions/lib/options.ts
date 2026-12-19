// src/features/learning/memory-questions/lib/options.ts
/**
 * Choices for the question generator. Shared by the form and the server side
 * so the defaults and the "Other" rule are defined once.
 */

export const DEFAULT_QUESTION_TYPE = "Recall (short answer)";
export const OTHER_QUESTION_TYPE = "Other";
export const CUSTOM_TYPE_MAX = 60;

export const QUESTION_TYPE_OPTIONS: ReadonlyArray<{ value: string; hint: string }> = [
  { value: DEFAULT_QUESTION_TYPE, hint: "Asks for the fact in your own words." },
  { value: "Fill in the blank", hint: "Hides one key term behind a blank." },
  { value: "True or false", hint: "A statement to judge, with the reason." },
  { value: "Term to definition", hint: "Gives a term and asks what it means." },
  { value: "Why or how", hint: "Asks for the reason or the process." },
  { value: OTHER_QUESTION_TYPE, hint: "Describe the type you want below." },
];

/** "auto" lets the model choose 3 to 8 questions from how much the content holds. */
export const AUTO_COUNT = "auto";
export const COUNT_OPTIONS = [3, 5, 8, 10] as const;
export type CountChoice = (typeof COUNT_OPTIONS)[number] | typeof AUTO_COUNT;
export const DEFAULT_COUNT: CountChoice = AUTO_COUNT;

/** The count sent to the server: a number, or null for auto. */
export function resolveCount(choice: CountChoice): number | null {
  return choice === AUTO_COUNT ? null : choice;
}

/** The type sent to the server: the chosen option, or the learner's own text for "Other". */
export function resolveQuestionType(choice: string, custom: string): string {
  return choice === OTHER_QUESTION_TYPE ? custom.trim() : choice;
}
