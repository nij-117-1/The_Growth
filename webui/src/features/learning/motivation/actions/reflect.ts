// src/features/learning/motivation/actions/reflect.ts
/**
 * Server Action for journaling reflection. Validates the form, then asks the
 * signed-in user's model for three prompts and a perspective shift.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import type { ActionOutcome } from "../lib/outcome";
import {
  ReflectionFormSchema,
  ReflectionRequestSchema,
  type ReflectionFormValues,
  type ReflectionRequest,
  type ReflectionResponse,
} from "../types";
import { generateReflection } from "../lib/generate";

export async function reflectionAction(input: ReflectionFormValues): Promise<ActionOutcome<ReflectionResponse>> {
  await validateIdentity();
  try {
    return { ok: true, data: await makeReflection(input) };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "No prompts could be made. Please try again." };
  }
}

async function makeReflection(input: ReflectionFormValues): Promise<ReflectionResponse> {
  const form = safeParse(ReflectionFormSchema, input, "Invalid reflection request");

  const payload: ReflectionRequest = {
    current_mood: form.current_mood,
    goal_alignment: form.goal_alignment,
    ...(form.recent_patterns ? { recent_patterns: form.recent_patterns } : {}),
  };
  safeParse(ReflectionRequestSchema, payload, "Invalid reflection payload");

  return generateReflection(payload);
}
