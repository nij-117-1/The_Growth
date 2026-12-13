// src/features/learning/guides/actions/task.ts
/**
 * Server Action for guide tasks. Validates the form, then asks the signed-in
 * user's model for mentor feedback and actionable tasks.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  GuideRequestSchema,
  GuideTaskFormSchema,
  type GuideRequest,
  type GuideResponse,
  type GuideTaskFormValues,
} from "../types";
import { generateGuideTasks } from "../lib/generate";
import { splitLines } from "../lib/text";

export async function guideTaskAction(input: GuideTaskFormValues): Promise<GuideResponse> {
  safeParse(GuideTaskFormSchema, input, "Invalid guide task request");

  const payload: GuideRequest = {
    subject: input.subject,
    goal: input.goal,
    current_level: input.current_level,
    count: input.count,
    ...(splitLines(input.history).length ? { history: splitLines(input.history) } : {}),
    ...(input.instructions.trim() ? { instructions: input.instructions.trim() } : {}),
  };
  safeParse(GuideRequestSchema, payload, "Invalid guide task payload");

  return generateGuideTasks(payload);
}
