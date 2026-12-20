// src/features/practice/testing-portal/lib/pastQuestions.ts
/**
 * Helper to normalize a free-form "past questions" textarea block into the
 * `array[string]` shape expected by the Testing Portal API
 * (Backend/practice/testing_portal/api.md).
 */
export function splitPastQuestions(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** Only this many of the most recent past questions are sent to the model. */
export const MAX_PAST_QUESTIONS = 5;

/** The last MAX_PAST_QUESTIONS lines (the most recent entries). Older lines are kept in the box but not sent. */
export function recentPastQuestions(value: string): string[] {
  return splitPastQuestions(value).slice(-MAX_PAST_QUESTIONS);
}
