// src/features/tools/ai-detector/actions/humanize.ts
/**
 * Server Action for the AI Detector "humanize" step.
 * Rewrites AI-sounding text into natural prose, passing along the detector
 * feedback and any extra user comments from the wizard.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { HumanizeFormSchema, type HumanizeFormValues, type HumanizerResponse } from "../types";
import { humanizeInstructions, humanizeOrder, humanizeSchema } from "../lib/prompts";

const TEMPERATURE = 0.7;

export async function humanizeTextAction(input: HumanizeFormValues): Promise<HumanizerResponse> {
  const parsed = HumanizeFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Invalid humanize request: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }
  const values = parsed.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: humanizeInstructions,
    sections: [
      { label: "Text to humanize", value: values.ai_text },
      { label: "Target tone", value: values.target_tone },
      { label: "Detection feedback", value: values.detection_feedback },
      { label: "Additional comments", value: values.additional_comments },
    ],
    schema: humanizeSchema,
    toolName: "return_humanized_text",
    toolDescription:
      "Return the rewritten human-sounding text, the changes made, and the confidence that it passes as human-written.",
    orderRule: humanizeOrder,
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("Humanization failed:", result.error);
    throw new Error(result.error);
  }

  const data = result.data;
  return {
    humanized_text: data.humanized_text,
    changes_made: data.changes_made,
    confidence: data.confidence,
  };
}
