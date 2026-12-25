// src/features/linguistic/rewriter/actions/process.ts
/**
 * Server Action for the Rewriter. Errors are returned, not thrown: production builds replace
 * the message of a thrown Server Action error, so the user would not see why it failed.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { RewriteFormSchema, type RewriteActionResult, type RewriteFormValues } from "../types";
import {
  REWRITER_TOOL_DESCRIPTION,
  REWRITER_TOOL_NAME,
  goalInstructions,
  rewriterInstructions,
  rewriterOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;
/** Proofreading should change as little as possible. */
const PROOFREAD_TEMPERATURE = 0.2;

export async function rewriterProcessAction(input: RewriteFormValues): Promise<RewriteActionResult> {
  const check = RewriteFormSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: check.error.issues.map((i) => i.message).join(" ") };
  }
  const values = check.data;

  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    // Without a chosen pair the rewriter still works, and explains in English.
    const pair = await getChosenLanguagePairForCurrentUser().catch(() => null);
    const result = await runStructured({
      client,
      modelName,
      instructions: rewriterInstructions,
      sections: [
        { label: "Original text", value: values.original_text },
        { label: "Target tone", value: values.target_tone },
        { label: "Audience", value: values.audience },
        { label: "Transformation goal", value: goalInstructions[values.transformation_goal] },
        { label: "Custom instructions", value: values.custom_instructions },
        { label: "Explanation language", value: pair?.nativeLanguage },
      ],
      schema: rewriterOutputSchema,
      toolName: REWRITER_TOOL_NAME,
      toolDescription: REWRITER_TOOL_DESCRIPTION,
      temperature: values.transformation_goal === "proofread" ? PROOFREAD_TEMPERATURE : TEMPERATURE,
    });
    return result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "The rewrite failed. Please try again." };
  }
}
