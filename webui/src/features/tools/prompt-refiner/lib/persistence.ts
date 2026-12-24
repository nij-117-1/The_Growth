// src/features/tools/prompt-refiner/lib/persistence.ts
// Safe restore of the browser-only draft: the form and the last refined prompt.
import type { PromptRefinerFormValues, PromptRefinerResult } from "../types";
import { toPromptRefinerResult } from "./normalise";
import { DETAILS_MAX, GOAL_MAX, ORIGINAL_MAX, PROMPT_MAX } from "./validate";

export const PROMPT_REFINER_DRAFT_KEY = "tools.prompt-refiner.draft.v1";

export interface PromptRefinerDraft {
  form: PromptRefinerFormValues;
  result: PromptRefinerResult | null;
}

export const EMPTY_FORM: PromptRefinerFormValues = { originalPrompt: "", goal: "", constraints: "", details: "" };

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

/** Returns a usable draft from stored JSON. Anything damaged falls back to empty. */
export function restoreDraft(raw: string | null): PromptRefinerDraft {
  try {
    const saved = JSON.parse(raw ?? "null") as { form?: Record<string, unknown>; result?: unknown } | null;
    const form = saved?.form ?? {};
    const result = saved?.result ? toPromptRefinerResult(saved.result) : null;
    return {
      form: {
        originalPrompt: text(form.originalPrompt, ORIGINAL_MAX),
        goal: text(form.goal, GOAL_MAX),
        constraints: text(form.constraints, PROMPT_MAX),
        details: text(form.details, DETAILS_MAX),
      },
      result,
    };
  } catch {
    return { form: EMPTY_FORM, result: null };
  }
}

/** Adds the answered questions to the earlier answers. Blank answers are skipped; the newest text is kept if too long. */
export function addAnswers(details: string, questions: string[], answers: string[]): string {
  const added = questions.flatMap((question, index) => {
    const answer = answers[index]?.trim();
    return answer ? [`Q: ${question}\nA: ${answer}`] : [];
  });
  return [details.trim(), ...added].filter(Boolean).join("\n").slice(-DETAILS_MAX);
}
