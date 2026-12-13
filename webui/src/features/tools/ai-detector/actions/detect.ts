// src/features/tools/ai-detector/actions/detect.ts
/**
 * Server Action for the AI Detector "detect" step.
 * Scores how likely the submitted text is AI-generated and returns the
 * verdict, flagged patterns, and suggested changes.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { DetectFormSchema, type AIDetectionResponse, type DetectFormValues } from "../types";
import { detectInstructions, detectOrder, detectSchema } from "../lib/prompts";

const TEMPERATURE = 0.2;

export async function detectTextAction(input: DetectFormValues): Promise<AIDetectionResponse> {
  const parsed = DetectFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Invalid AI detection request: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }
  const values = parsed.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: detectInstructions,
    sections: [
      { label: "Text to check", value: values.text_to_check },
      { label: "Additional comments", value: values.additional_comments },
    ],
    schema: detectSchema,
    toolName: "report_ai_detection",
    toolDescription:
      "Return the reasoning, flagged patterns, suggested changes, AI score, and verdict for the text.",
    orderRule: detectOrder,
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("AI detection failed:", result.error);
    throw new Error(result.error);
  }

  const data = result.data;
  return {
    ai_score: data.ai_score,
    verdict: data.verdict,
    reason: data.reason,
    flagged_patterns: data.flagged_patterns,
    suggested_changes: data.suggested_changes,
  };
}
