// src/features/tools/prompt-refiner/types.ts
// Ported from android/src/features/prompt-refiner/types.ts.

export interface PromptRefinerFormValues {
  originalPrompt: string;
  goal: string;
  constraints: string;
  /** Answers to the model's clarifying questions, as question and answer lines. */
  details?: string;
}

export interface PromptRefinerResult {
  refinedPrompt: string;
  changes: string[];
  clarifyingQuestions: string[];
}

/** Result shape returned by every server action in this feature. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
