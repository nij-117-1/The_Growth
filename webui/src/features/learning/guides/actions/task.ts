// src/features/learning/guides/actions/task.ts
/**
 * Server Action for guide tasks. Validates the form, then asks the signed-in
 * user's model for mentor feedback and actionable tasks.
 */
"use server";

import { safeParse } from "@/lib/validate";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { asResult, type ActionResult } from "../lib/result";
import {
  GuideRequestSchema,
  GuideTaskFormSchema,
  type GuideRequest,
  type GuideResponse,
  type GuideTaskFormValues,
} from "../types";
import { generateGuideTasks } from "../lib/generate";
import { splitLines } from "../lib/text";

export async function guideTaskAction(input: GuideTaskFormValues): Promise<ActionResult<GuideResponse>> {
  return asResult(async () => {
    await validateIdentity();
    const form = safeParse(GuideTaskFormSchema, input, "Invalid guide task request");

    const payload: GuideRequest = {
      subject: form.subject,
      goal: form.goal,
      current_level: form.current_level,
      count: form.count,
      ...(splitLines(form.history).length ? { history: splitLines(form.history) } : {}),
      ...(form.instructions.trim() ? { instructions: form.instructions.trim() } : {}),
    };
    safeParse(GuideRequestSchema, payload, "Invalid guide task payload");

    return generateGuideTasks(payload);
  });
}
