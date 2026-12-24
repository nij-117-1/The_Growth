/**
 * Server Action: estimates how AI-written a text reads and returns the verdict,
 * the patterns behind it, and suggested changes.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  DetectFormSchema,
  type ActionResult,
  type AIDetectionResponse,
  type DetectFormValues,
} from "../types";
import { detectInstructions, detectOrder, detectSchema } from "../lib/prompts";
import { asActionResult } from "./run";

const TEMPERATURE = 0.2;
const FAILURE = "The check did not finish. Your text is kept, so try again.";

export async function detectTextAction(
  input: DetectFormValues,
): Promise<ActionResult<AIDetectionResponse>> {
  const parsed = DetectFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(", ") };
  }
  const values = parsed.data;

  return asActionResult<AIDetectionResponse>(FAILURE, async () => {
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
      return { ok: false, error: FAILURE };
    }
    return { ok: true, data: result.data };
  });
}
