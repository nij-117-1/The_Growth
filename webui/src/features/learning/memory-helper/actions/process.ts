// src/features/learning/memory-helper/actions/process.ts
/**
 * Server Action for the Memory Helper. Validates the form, then asks the
 * signed-in user's model for mnemonics and a retention plan.
 */
"use server";

import { asResult, type ActionResult } from "@/features/learning/memory-helper/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import {
  MemoryRequestFormSchema,
  type MemoryRequest,
  type MemoryRequestFormValues,
  type MemoryResponse,
} from "../types";
import { generateMemoryHooks } from "../lib/generate";

export async function memoryProcessAction(
  input: MemoryRequestFormValues
): Promise<ActionResult<MemoryResponse>> {
  return asResult(async () => {
    await validateIdentity();
    const { topic, technique } = safeParse(MemoryRequestFormSchema, input, "Invalid memory request");
    const payload: MemoryRequest = { topic, technique };

    return generateMemoryHooks(payload);
  });
}
