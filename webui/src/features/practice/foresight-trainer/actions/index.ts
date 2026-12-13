// src/features/practice/foresight-trainer/actions/index.ts
/**
 * Server Actions for the Foresight Trainer: start (blueprint, opening scene, options) and decision
 * (evaluation, consequences, insight, then the next scene or the final progress report). Each
 * step calls the signed-in user's model in the same order as the Python pipeline.
 */
"use server";

import type { z } from "zod";
import { generate } from "../lib/generate";
import {
  CONSEQUENCE_INSTRUCTIONS,
  CONTEXT_ANALYZER_INSTRUCTIONS,
  DECISION_EVALUATOR_INSTRUCTIONS,
  INSIGHT_INSTRUCTIONS,
  NEXT_SCENE_INSTRUCTIONS,
  OPTION_DESIGNER_INSTRUCTIONS,
  PROGRESS_INSTRUCTIONS,
  SITUATION_INSTRUCTIONS,
} from "../lib/prompts";
import {
  EVALUATION_ORDER_RULE,
  PROGRESS_ORDER_RULE,
  blueprintOutputSchema,
  consequencesOutputSchema,
  evaluationOutputSchema,
  insightOutputSchema,
  nextSceneOutputSchema,
  optionsOutputSchema,
  progressOutputSchema,
  sceneOutputSchema,
} from "../lib/schemas";
import {
  DecisionRequestSchema,
  StartFormSchema,
  StartRequestSchema,
  type DecisionEvaluation,
  type DecisionRecord,
  type DecisionRequest,
  type DecisionResponse,
  type StartFormValues,
  type StartRequest,
  type StartResponse,
} from "../types";

const CREATIVE = 0.8;
const ANALYTICAL = 0.3;

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? fallback);
}

function jsonOf(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/** Builds the history record for one decision. Mirrors the Python _build_decision_record. */
function recordOf(sceneNumber: number, choice: string, evaluation: DecisionEvaluation): DecisionRecord {
  return {
    scene_number: sceneNumber,
    choice_made: choice,
    approach_type: evaluation.thinking_pattern,
    scores: evaluation.scores,
    thinking_pattern: evaluation.thinking_pattern,
    key_blind_spot: evaluation.blind_spots[0] ?? "Unknown",
  };
}

export async function startForesightAction(input: StartFormValues): Promise<StartResponse> {
  assertValid(StartFormSchema, input, "Invalid foresight start request");
  const payload: StartRequest = {
    user_context: input.user_context,
    main_theme: input.main_theme,
    difficulty: input.difficulty,
    max_scenes: input.max_scenes,
  };
  assertValid(StartRequestSchema, payload, "Invalid foresight start payload");

  const blueprint = await generate({
    instructions: CONTEXT_ANALYZER_INSTRUCTIONS,
    sections: [
      { label: "User context", value: payload.user_context },
      { label: "Main theme", value: payload.main_theme },
      { label: "Difficulty level", value: payload.difficulty },
    ],
    schema: blueprintOutputSchema,
    toolName: "return_scenario_blueprint",
    toolDescription: "Return the structured scenario blueprint.",
    temperature: ANALYTICAL,
  });
  const blueprintText = jsonOf(blueprint);

  const opening = await generate({
    instructions: SITUATION_INSTRUCTIONS,
    sections: [
      { label: "Scenario blueprint", value: blueprintText },
      { label: "Scene number", value: "1" },
      { label: "Previous context", value: "This is the opening scene." },
    ],
    schema: sceneOutputSchema,
    toolName: "return_opening_scene",
    toolDescription: "Return the opening scene, its decision point, and the time pressure.",
    temperature: CREATIVE,
  });

  const designed = await generate({
    instructions: OPTION_DESIGNER_INSTRUCTIONS,
    sections: [
      { label: "Decision point", value: opening.decision_point },
      { label: "Scene narrative", value: opening.scene_narrative },
      { label: "Scenario blueprint", value: blueprintText },
    ],
    schema: optionsOutputSchema,
    toolName: "return_scene_options",
    toolDescription: "Return the options for the decision point and the custom-option prompt.",
    temperature: CREATIVE,
  });

  return {
    scene: {
      scene_narrative: opening.scene_narrative,
      decision_point: opening.decision_point,
      time_pressure: opening.time_pressure,
      difficulty_adjustment: null,
    },
    options: designed.options,
    custom_option_prompt: designed.custom_option_prompt,
    blueprint,
    max_scenes: payload.max_scenes,
    status: "success",
  };
}

export async function decideAction(input: DecisionRequest): Promise<DecisionResponse> {
  assertValid(DecisionRequestSchema, input, "Invalid decision request");
  const blueprintText = jsonOf(input.blueprint);

  const evaluation = await generate({
    instructions: DECISION_EVALUATOR_INSTRUCTIONS,
    sections: [
      { label: "User's choice", value: input.choice },
      { label: "User's reasoning", value: input.reasoning },
      { label: "Options", value: jsonOf(input.options) },
      { label: "Scenario blueprint", value: blueprintText },
    ],
    schema: evaluationOutputSchema,
    toolName: "return_decision_evaluation",
    toolDescription: "Return the evaluation of the user's choice and reasoning, with dimension scores.",
    temperature: ANALYTICAL,
    orderRule: EVALUATION_ORDER_RULE,
  });
  const evaluationText = jsonOf(evaluation);

  const insight = await generate({
    instructions: INSIGHT_INSTRUCTIONS,
    sections: [
      { label: "Evaluation", value: evaluationText },
      { label: "User's reasoning", value: input.reasoning },
      { label: "Scene number", value: String(input.scene_number) },
      { label: "Decision history", value: input.decision_history.length ? jsonOf(input.decision_history) : "" },
    ],
    schema: insightOutputSchema,
    toolName: "return_cognitive_insight",
    toolDescription: "Return the meta-level insight about the user's thinking pattern.",
    temperature: ANALYTICAL,
  });

  const consequences = await generate({
    instructions: CONSEQUENCE_INSTRUCTIONS,
    sections: [
      { label: "User's choice", value: input.choice },
      { label: "User's reasoning", value: input.reasoning },
      { label: "Scenario blueprint", value: blueprintText },
      { label: "Scene narrative", value: input.scene_narrative },
      { label: "Evaluation", value: evaluationText },
    ],
    schema: consequencesOutputSchema,
    toolName: "return_consequences",
    toolDescription: "Return the realistic consequences of the user's choice.",
    temperature: CREATIVE,
  });

  const updatedHistory = [...input.decision_history, recordOf(input.scene_number, input.choice, evaluation)];

  if (input.scene_number >= input.max_scenes) {
    const progress = await generate({
      instructions: PROGRESS_INSTRUCTIONS,
      sections: [
        { label: "Decision history", value: jsonOf(updatedHistory) },
        { label: "Main theme", value: input.theme },
      ],
      schema: progressOutputSchema,
      toolName: "return_progress_report",
      toolDescription: "Return the progress report across all scenes of this scenario.",
      temperature: ANALYTICAL,
      orderRule: PROGRESS_ORDER_RULE,
    });
    return {
      evaluation,
      consequences,
      insight,
      scenario_complete: true,
      decision_history: updatedHistory,
      progress_report: progress,
      status: "success",
    };
  }

  const nextSceneNumber = input.scene_number + 1;
  const previousSummary = `Scene ${input.scene_number}: User chose '${input.choice}'. ${consequences.world_state_update}`;
  const next = await generate({
    instructions: NEXT_SCENE_INSTRUCTIONS,
    sections: [
      { label: "Consequences", value: jsonOf(consequences) },
      { label: "Scenario blueprint", value: blueprintText },
      { label: "Scene number", value: String(nextSceneNumber) },
      { label: "Previous scene summary", value: previousSummary },
      { label: "Evaluation", value: evaluationText },
    ],
    schema: nextSceneOutputSchema,
    toolName: "return_next_scene",
    toolDescription: "Return the next scene, its decision point, and the difficulty adjustment.",
    temperature: CREATIVE,
  });

  const nextOptions = await generate({
    instructions: OPTION_DESIGNER_INSTRUCTIONS,
    sections: [
      { label: "Decision point", value: next.decision_point },
      { label: "Scene narrative", value: next.scene_narrative },
      { label: "Scenario blueprint", value: blueprintText },
    ],
    schema: optionsOutputSchema,
    toolName: "return_scene_options",
    toolDescription: "Return the options for the decision point and the custom-option prompt.",
    temperature: CREATIVE,
  });

  return {
    evaluation,
    consequences,
    insight,
    scenario_complete: false,
    decision_history: updatedHistory,
    next_scene: {
      scene_narrative: next.scene_narrative,
      decision_point: next.decision_point,
      time_pressure: next.time_pressure,
      difficulty_adjustment: next.difficulty_adjustment.trim() || null,
    },
    next_options: nextOptions.options,
    custom_option_prompt: nextOptions.custom_option_prompt,
    status: "success",
  };
}
