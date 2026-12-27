// src/features/practice/grader/actions/evaluate.ts
/**
 * Server Actions for the Performance Grader. They grade a user's answer (text and/or image) against a
 * target objective. The model runs on the server with the signed-in user's AI settings.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { GRADER_INSTRUCTIONS } from "../lib/prompts";
import { MAX_IMAGE_BYTES } from "../lib/image";
import { gradingOrder, gradingOutput } from "../lib/schema";
import {
  ExpectedLevelSchema,
  type GraderPayload,
  type GradingResponse,
  type TheoreticalGradingPayload,
} from "../types";

const TEMPERATURE = 0.2;

interface ImageInput {
  mimeType: string;
  base64: string;
}

/**
 * Reads the uploaded image as base64. The image is sent as it is: no resizing is done here.
 * Returns undefined when there is no image.
 */
async function readImage(file: File | null | undefined): Promise<ImageInput | undefined> {
  if (!file || file.size === 0) return undefined;
  if (!file.type.startsWith("image/")) throw new UserFacingError("File must be an image.");
  if (file.size > MAX_IMAGE_BYTES) throw new UserFacingError("The image is too large. Use an image under 8 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  return { mimeType: file.type, base64: bytes.toString("base64") };
}

/** Grades one submission. Throws a readable error when the input is invalid or the model fails. */
async function gradeSubmission(fields: TheoreticalGradingPayload, file: File | null | undefined): Promise<GradingResponse> {
  const level = ExpectedLevelSchema.safeParse(fields.expected_level);
  if (!level.success) throw new UserFacingError("Invalid expected level");

  const text = fields.user_answer_text.trim();
  const image = await readImage(file);
  if (!text && !image) throw new UserFacingError("Provide either an answer or an image to grade.");

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    temperature: TEMPERATURE,
    instructions: GRADER_INSTRUCTIONS,
    sections: [
      { label: "Scenario", value: fields.scenario },
      { label: "Question asked", value: fields.question_asked },
      { label: "Target objective", value: fields.target_objective },
      { label: "Expected level", value: level.data },
      { label: "User answer (text)", value: text },
    ],
    images: image ? [image] : undefined,
    schema: gradingOutput,
    toolName: "submit_grade",
    toolDescription: "Return the analysis, strengths, weaknesses, feedback, top fix, stronger answer, score, and whether the objective was met.",
    orderRule: gradingOrder,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return { ...result.data, status: "success" };
}

/** Grades a full submission from the standalone Grader page. */
export async function evaluateSubmissionAction(payload: GraderPayload): Promise<ActionResult<GradingResponse>> {
  return safeAction(() => gradeSubmission(payload, payload.image));
}

/** Grades a textual (and optionally image) answer from the Theoretical question page. */
export async function evaluateTheoreticalAnswerAction(
  payload: TheoreticalGradingPayload,
): Promise<ActionResult<GradingResponse>> {
  return safeAction(() => gradeSubmission(payload, payload.image));
}
