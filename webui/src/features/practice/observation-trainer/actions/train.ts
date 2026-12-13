// src/features/practice/observation-trainer/actions/train.ts
/**
 * Server Action for the observation training run. It describes the image, then evaluates the user's
 * observations and (optionally) reveals the details they missed. The steps run on the server with the
 * signed-in user's AI settings. Same pipeline as Backend/practice/observation_trainer/services.py.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { DESCRIBER_INSTRUCTIONS, EVALUATOR_INSTRUCTIONS, REVEALER_INSTRUCTIONS } from "../lib/prompts";
import {
  describeOutput,
  evaluatorOrder,
  evaluatorOutput,
  revealerOrder,
  revealerOutput,
} from "../lib/schema";
import { TrainRequestSchema, type TrainRequest, type TrainResponse } from "../types";

const TEMPERATURE = 0.3;
const DATA_URL = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;

interface ImageInput {
  mimeType: string;
  base64: string;
}

/** The form sends the image as a data URL. Other forms of image input are not supported by the runner. */
function parseImage(image: string): ImageInput {
  const match = DATA_URL.exec(image.trim());
  if (!match) throw new Error("Upload the image as a file (PNG, JPEG, or similar).");
  return { mimeType: match[1], base64: match[2].replace(/\s/g, "") };
}

/** One structured call with the image attached. Throws a readable error when the model fails. */
async function runVision<S extends z.ZodType>(
  image: ImageInput,
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature" | "images">,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    ...options,
    client,
    modelName,
    images: [image],
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

function describeImage(image: ImageInput, contextCategory: string | undefined) {
  return runVision(image, {
    instructions: DESCRIBER_INSTRUCTIONS,
    sections: [{ label: "Context category", value: contextCategory }],
    schema: describeOutput,
    toolName: "describe_image",
    toolDescription: "Return the ground-truth description of the image, its key elements, and its subtle details.",
  });
}

function evaluateObservations(
  image: ImageInput,
  groundTruth: string,
  input: TrainRequest,
) {
  return runVision(image, {
    instructions: EVALUATOR_INSTRUCTIONS,
    sections: [
      { label: "Ground-truth image description", value: groundTruth },
      { label: "User observations", value: input.user_observations },
      { label: "Training scenario", value: input.training_scenario },
      { label: "Context category", value: input.context_category },
    ],
    schema: evaluatorOutput,
    toolName: "evaluate_observations",
    toolDescription: "Return the assessment of the user's observations, the feedback, the rating, and the score.",
    orderRule: evaluatorOrder,
  });
}

function revealHiddenDetails(
  image: ImageInput,
  groundTruth: string,
  input: TrainRequest,
) {
  return runVision(image, {
    instructions: REVEALER_INSTRUCTIONS,
    sections: [
      { label: "Ground-truth image description", value: groundTruth },
      { label: "User observations", value: input.user_observations },
      { label: "Training scenario", value: input.training_scenario },
      { label: "Training focus", value: input.training_focus },
    ],
    schema: revealerOutput,
    toolName: "reveal_hidden_details",
    toolDescription: "Return the details the user missed, the skill gap, the training tip, and the exercise.",
    orderRule: revealerOrder,
  });
}

export async function trainObservationAction(input: TrainRequest): Promise<TrainResponse> {
  const parsed = TrainRequestSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid training request");
  const data = parsed.data;
  const image = parseImage(data.image);

  const description = await describeImage(image, data.context_category);
  const [evaluation, reveal] = await Promise.all([
    evaluateObservations(image, description.detailed_description, data),
    data.reveal_hidden ? revealHiddenDetails(image, description.detailed_description, data) : Promise.resolve(null),
  ]);

  return {
    image_analysis: {
      ground_truth_description: description.detailed_description,
      key_elements: description.key_elements,
      subtle_details: description.subtle_details,
    },
    evaluation: {
      accuracy_assessment: evaluation.accuracy_assessment,
      scenario_relevance: evaluation.scenario_relevance_assessment,
      rating: evaluation.observation_rating,
      score: evaluation.score_out_of_10,
      strengths: evaluation.strengths,
      areas_for_improvement: evaluation.areas_for_improvement,
      scenario_feedback: evaluation.scenario_specific_feedback,
      feedback: evaluation.feedback_message,
    },
    hidden_details: reveal
      ? {
          missed_items: reveal.missed_details,
          potential_score: reveal.observation_score_if_these_noticed,
          skill_gap: reveal.scenario_skill_gap,
          training_tip: reveal.training_tip,
          practice_exercise: reveal.practice_exercise,
          encouragement: reveal.encouragement,
        }
      : null,
    training_scenario: data.training_scenario,
    status: "success",
  };
}
