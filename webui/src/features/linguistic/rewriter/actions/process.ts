// src/features/linguistic/rewriter/actions/process.ts
/**
 * Server Action for the Rewriter (replaces POST /linguistic/rewriter/process).
 * Rewrites text to improve quality, adjust tone, or change structure while
 * preserving the original intent.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  RewriteFormSchema,
  type RewriteFormValues,
  type RewriteResponse,
} from "../types";
import {
  REWRITER_TOOL_DESCRIPTION,
  REWRITER_TOOL_NAME,
  rewriterInstructions,
  rewriterOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;

export async function rewriterProcessAction(
  input: RewriteFormValues
): Promise<RewriteResponse> {
  const check = RewriteFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid rewrite request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  const values = check.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: rewriterInstructions,
    sections: [
      { label: "Original text", value: values.original_text },
      { label: "Target tone", value: values.target_tone },
      { label: "Audience", value: values.audience },
      { label: "Transformation goal", value: values.transformation_goal },
      { label: "Custom instructions", value: values.custom_instructions },
    ],
    schema: rewriterOutputSchema,
    toolName: REWRITER_TOOL_NAME,
    toolDescription: REWRITER_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
