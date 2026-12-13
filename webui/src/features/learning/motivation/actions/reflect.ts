// src/features/learning/motivation/actions/reflect.ts
/**
 * Server Action for journaling reflection. Validates the form, then asks the
 * signed-in user's model for three prompts and a perspective shift.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  ReflectionFormSchema,
  ReflectionRequestSchema,
  type ReflectionFormValues,
  type ReflectionRequest,
  type ReflectionResponse,
} from "../types";
import { generateReflection } from "../lib/generate";

export async function reflectionAction(input: ReflectionFormValues): Promise<ReflectionResponse> {
  safeParse(ReflectionFormSchema, input, "Invalid reflection request");

  const payload: ReflectionRequest = {
    current_mood: input.current_mood,
    goal_alignment: input.goal_alignment,
    ...(input.recent_patterns.trim() ? { recent_patterns: input.recent_patterns.trim() } : {}),
  };
  safeParse(ReflectionRequestSchema, payload, "Invalid reflection payload");

  return generateReflection(payload);
}
