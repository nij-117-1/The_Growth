/**
 * Server Action: rewrites AI-sounding text in the chosen tone, using the
 * detector feedback and any extra instructions.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  HumanizeFormSchema,
  type ActionResult,
  type HumanizeFormValues,
  type HumanizerResponse,
} from "../types";
import { humanizeInstructions, humanizeOrder, humanizeSchema } from "../lib/prompts";
import { asActionResult } from "./run";

const TEMPERATURE = 0.7;
const FAILURE = "The rewrite did not finish. Your text is kept, so try again.";

export async function humanizeTextAction(
  input: HumanizeFormValues,
): Promise<ActionResult<HumanizerResponse>> {
  const parsed = HumanizeFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join(", ") };
  }
  const values = parsed.data;

  return asActionResult<HumanizerResponse>(FAILURE, async () => {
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
      return { ok: false, error: FAILURE };
    }
    return { ok: true, data: result.data };
  });
}
