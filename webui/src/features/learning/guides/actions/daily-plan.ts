// src/features/learning/guides/actions/daily-plan.ts
/**
 * Server Action for the daily study plan. Validates the form, then asks the
 * signed-in user's model for a plan with roadmap, gap analysis, and exercise.
 */
"use server";

import { safeParse } from "@/lib/validate";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { asResult, type ActionResult } from "../lib/result";
import {
  DailyPlannerFormSchema,
  DailyPlannerRequestSchema,
  type DailyPlannerFormValues,
  type DailyPlannerRequest,
  type DailyPlannerResponse,
} from "../types";
import { generateDailyPlan } from "../lib/generate";
import { learningFocusOptions } from "../lib/options";
import { resolveChoice } from "@/lib/random-choice";

export async function dailyPlanAction(input: DailyPlannerFormValues): Promise<ActionResult<DailyPlannerResponse>> {
  return asResult(async () => {
    await validateIdentity();
    const form = safeParse(DailyPlannerFormSchema, input, "Invalid daily plan request");

    const payload: DailyPlannerRequest = {
      master_topic: form.master_topic,
      user_level: form.user_level,
      target_mastery: form.target_mastery,
      minutes_available: form.minutes_available,
      ...(form.existing_knowledge.trim() ? { existing_knowledge: form.existing_knowledge.trim() } : {}),
      // Random becomes one real focus, so the saved plan shows the focus that was used.
      learning_focus: resolveChoice(form.learning_focus, learningFocusOptions) as DailyPlannerRequest["learning_focus"],
      ...(form.subtopic_preference.trim()
        ? { subtopic_preference: form.subtopic_preference.trim() }
        : {}),
      ...(form.history.trim() ? { history: form.history.trim() } : {}),
    };
    safeParse(DailyPlannerRequestSchema, payload, "Invalid daily plan payload");

    return generateDailyPlan(payload);
  });
}
