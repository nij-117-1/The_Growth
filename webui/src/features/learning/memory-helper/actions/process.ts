// src/features/learning/memory-helper/actions/process.ts
/**
 * Server Action for the Memory Helper. Validates the form, then asks the
 * signed-in user's model for mnemonics and a retention plan.
 */
"use server";

import { safeParse } from "@/lib/validate";
import {
  MemoryRequestFormSchema,
  MemoryRequestSchema,
  type MemoryRequest,
  type MemoryRequestFormValues,
  type MemoryResponse,
} from "../types";
import { generateMemoryHooks } from "../lib/generate";

export async function memoryProcessAction(
  input: MemoryRequestFormValues
): Promise<MemoryResponse> {
  safeParse(MemoryRequestFormSchema, input, "Invalid memory request");

  const payload: MemoryRequest = {
    topic: input.topic,
    technique: input.technique,
  };
  safeParse(MemoryRequestSchema, payload, "Invalid memory payload");

  return generateMemoryHooks(payload);
}
