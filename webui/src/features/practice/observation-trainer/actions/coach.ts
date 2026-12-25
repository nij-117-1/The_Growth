// src/features/practice/observation-trainer/actions/coach.ts
/**
 * Server Actions for coach chat mode. startCoachAction describes the image once. coachReplyAction answers
 * each learner message from that text description (no image is resent). Both use the signed-in user's
 * AI settings through getLlmForCurrentUser.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { COACH_INSTRUCTIONS, DESCRIBER_INSTRUCTIONS } from "../lib/prompts";
import { coachReplyOutput, describeOutput } from "../lib/schema";
import { parseImage, runVision } from "../lib/vision";
import {
  CoachReplyRequestSchema,
  CoachStartRequestSchema,
  type CoachGroundTruth,
  type CoachMessage,
  type CoachReplyRequest,
  type CoachStartRequest,
} from "../types";

const COACH_TEMPERATURE = 0.4;
/** Only the most recent turns are sent, to keep each call small. */
const HISTORY_TURNS = 20;

export async function startCoachAction(
  input: CoachStartRequest,
): Promise<ActionResult<{ ground_truth: CoachGroundTruth }>> {
  return safeAction(async () => {
    const parsed = CoachStartRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid coaching request");
    const image = parseImage(parsed.data.image);

    const description = await runVision(image, {
      instructions: DESCRIBER_INSTRUCTIONS,
      sections: [{ label: "Context category", value: parsed.data.context_category }],
      schema: describeOutput,
      toolName: "describe_image",
      toolDescription: "Return the ground-truth description of the image, its key elements, and its subtle details.",
    });

    return {
      ground_truth: {
        detailed_description: description.detailed_description,
        key_elements: description.key_elements,
        subtle_details: description.subtle_details,
      },
    };
  });
}

function formatHistory(history: readonly CoachMessage[]): string {
  return history
    .slice(-HISTORY_TURNS)
    .map((message) => `${message.role === "user" ? "Learner" : "Coach"}: ${message.text}`)
    .join("\n\n");
}

export async function coachReplyAction(input: CoachReplyRequest): Promise<ActionResult<{ reply: string }>> {
  return safeAction(async () => {
    const parsed = CoachReplyRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid coaching request");
    const data = parsed.data;

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: COACH_INSTRUCTIONS,
      sections: [
        { label: "Ground-truth description", value: data.ground_truth.detailed_description },
        { label: "Key elements", value: data.ground_truth.key_elements.join("; ") },
        { label: "Subtle details", value: data.ground_truth.subtle_details.join("; ") },
        { label: "Training scenario", value: data.training_scenario },
        { label: "Training focus", value: data.training_focus },
        { label: "Conversation so far", value: formatHistory(data.history) },
        { label: "Learner's latest message", value: data.user_message },
      ],
      schema: coachReplyOutput,
      toolName: "coach_reply",
      toolDescription: "Return the coach's next reply to the learner, as Markdown text.",
      temperature: COACH_TEMPERATURE,
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return { reply: result.data.coach_reply };
  });
}
