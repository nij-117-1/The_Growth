// src/features/learning/pareto-topics/options.ts
/** Level presets (the learner can also type a level), starting values, and storage keys for 80/20 Topics. */
import type { ParetoFormValues } from "./types";

export const PARETO_LEVEL_PRESETS = ["beginner", "intermediate", "advanced"] as const;

export const PARETO_DEFAULTS: ParetoFormValues = {
  field: "",
  goal: "Do the core work",
  level: "beginner",
  instructions: "",
};

/** Storage namespace for the per-user saved lists (see user-data-store). */
export const PARETO_LIST_NAMESPACE = "pareto-topics-lists";

/** Browser draft key for the new-list form (UI cache only). */
export const PARETO_DRAFT_KEY = "learning.pareto-topics.draft.v1";

/** Short label for a saved list, such as "Do the core work · Advanced". */
export function formSummary(form: { goal: string; level: string }): string {
  const isPreset = (PARETO_LEVEL_PRESETS as readonly string[]).includes(form.level);
  const level = isPreset ? form.level.charAt(0).toUpperCase() + form.level.slice(1) : form.level;
  return `${form.goal} · ${level}`;
}
