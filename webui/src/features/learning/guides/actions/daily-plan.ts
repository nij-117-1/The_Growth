// src/features/learning/guides/actions/daily-plan.ts
/**
 * Server Action for the daily study plan. Validates the form, then asks the
 * signed-in user's model for a plan with roadmap, gap analysis, and exercise.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  DailyPlannerFormSchema,
  DailyPlannerRequestSchema,
  type DailyPlannerFormValues,
  type DailyPlannerRequest,
  type DailyPlannerResponse,
} from "../types";
import { generateDailyPlan } from "../lib/generate";

export async function dailyPlanAction(
  input: DailyPlannerFormValues
): Promise<DailyPlannerResponse> {
  safeParse(DailyPlannerFormSchema, input, "Invalid daily plan request");

  const payload: DailyPlannerRequest = {
    master_topic: input.master_topic,
    user_level: input.user_level,
    target_mastery: input.target_mastery,
    existing_knowledge: input.existing_knowledge,
    learning_focus: input.learning_focus,
    ...(input.subtopic_preference.trim()
      ? { subtopic_preference: input.subtopic_preference.trim() }
      : {}),
    ...(input.history.trim() ? { history: input.history.trim() } : {}),
  };
  safeParse(DailyPlannerRequestSchema, payload, "Invalid daily plan payload");

  return generateDailyPlan(payload);
}
