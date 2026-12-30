// src/features/practice/foresight-trainer/actions/index.ts
/**
 * Server Actions for the Foresight Trainer.
 *   - startForesightAction: one model call for the blueprint, opening scene, and options.
 *   - reviewDraftAction: one model call that reviews a draft choice. The story does not move, so the
 *     user can revise and submit again as often as they like.
 *   - decideAction: one model call that commits the choice: review, consequences, and the next scene
 *     (or the end). It never writes the report.
 *   - reportAction: one model call, made after the final commit. It is separate so a failed report
 *     keeps the feedback the user already has, and can be retried.
 * The model runs here only (see lib/generate.ts).
 */
"use server";

import type { z } from "zod";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { generate } from "../lib/generate";
import { overallOf } from "../lib/progress";
import { DECISION_INSTRUCTIONS, PROGRESS_INSTRUCTIONS, REVIEW_INSTRUCTIONS, START_INSTRUCTIONS } from "../lib/prompts";
import {
  DECISION_ORDER_RULE,
  REVIEW_ORDER_RULE,
  decisionOutputSchema,
  reviewOutputSchema,
  startOutputSchema,
} from "../lib/schemas";
import {
  DecisionRequestSchema,
  ProgressReportSchema,
  RANDOM_CHOICE,
  ReportRequestSchema,
  ReviewRequestSchema,
  ScenarioFormSchema,
  type ChoiceOption,
  type CoachReview,
  type DecisionRecord,
  type DecisionRequest,
  type DecisionResponse,
  type ReportRequest,
  type ReportResponse,
  type ReviewRequest,
  type ReviewResponse,
  type ScenarioFormValues,
  type ScenarioRecord,
  type StartResponse,
} from "../types";

const OPENING_TEMPERATURE = 0.9;
const TURN_TEMPERATURE = 0.6;
const REPORT_TEMPERATURE = 0.4;

/** Throws the first zod message, or the fallback. */
function parse<S extends z.ZodType>(schema: S, input: unknown, fallback: string): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new UserFacingError(result.error.issues[0]?.message ?? fallback);
  return result.data;
}

/** A setting as the model should read it: the user's text, or a note that the model chooses. */
function settingValue(value: string, randomNote: string): string {
  return value === RANDOM_CHOICE ? `Random: ${randomNote}` : value;
}

/** Random means 3 to 6 scenes. A preset is used as given. */
function sceneCount(value: ScenarioFormValues["max_scenes"]): number {
  if (value === RANDOM_CHOICE) return 3 + Math.floor(Math.random() * 4);
  return Number(value);
}

/** The option picked, or the user's own text. Throws when the request does not name a choice. */
function resolveChoice(request: DecisionRequest): {
  picked: ChoiceOption | undefined;
  choice: string;
  approach: string;
  tradeoff: string;
} {
  const picked = request.option_id ? request.options.find((option) => option.id === request.option_id) : undefined;
  if (request.option_id && !picked) throw new UserFacingError("That option is no longer on the table. Reload the scene.");
  if (!picked && !request.custom_choice) throw new UserFacingError("Pick an option, or write your own, first.");
  return {
    picked,
    choice: picked ? `${picked.id}. ${picked.title}` : request.custom_choice,
    approach: picked?.approach_type ?? "custom",
    tradeoff: picked?.hidden_tradeoff ?? "",
  };
}

/** The scene, the choice, and the user's settings, in the order the model reads them. */
function turnSections(request: DecisionRequest, choice: string, picked: ChoiceOption | undefined) {
  return [
    { label: "Scenario blueprint", value: JSON.stringify(request.blueprint, null, 2) },
    { label: "Skill being trained", value: request.theme },
    { label: "Custom instructions from the user", value: request.custom_instructions },
    { label: "Scene", value: `${request.scene_number} of ${request.max_scenes}` },
    { label: "Scene narrative", value: request.scene_narrative },
    { label: "Decision point", value: request.decision_point },
    { label: "Options", value: JSON.stringify(request.options, null, 2) },
    { label: "User's choice", value: picked ? choice : `Own option: ${choice}` },
    { label: "User's reasoning", value: request.reasoning },
    { label: "User's forecast of what happens next", value: request.forecast },
    { label: "Decisions so far", value: request.history.length ? JSON.stringify(request.history, null, 2) : "" },
  ];
}

type CoachFields = z.output<typeof reviewOutputSchema>;

/** The coach's part of the response, with the overall score worked out here. */
function coachReview(
  data: CoachFields,
  request: DecisionRequest,
  choice: string,
  approach: string,
  tradeoff: string,
): CoachReview {
  return {
    scene_number: request.scene_number,
    choice,
    reasoning: request.reasoning,
    approach_type: approach,
    hidden_tradeoff: tradeoff,
    scores: data.scores,
    overall_score: overallOf(data.scores),
    strengths: data.strengths,
    blind_spots: data.blind_spots,
    thinking_pattern: data.thinking_pattern,
    one_lesson: data.one_lesson,
    bias_alert: data.bias_alert,
    growth_edge: data.growth_edge,
    coaching_question: data.coaching_question,
  };
}

export async function startForesightAction(input: ScenarioFormValues): Promise<ActionResult<StartResponse>> {
  return safeAction(async () => {
    const form = parse(ScenarioFormSchema, input, "Invalid foresight start request");
    const scenarioId = globalThis.crypto.randomUUID();
    const scenes = sceneCount(form.max_scenes);

    const data = await generate({
      instructions: START_INSTRUCTIONS,
      sections: [
        { label: "Scenario ID (seed; make this scenario distinct)", value: scenarioId },
        { label: "Your role", value: settingValue(form.role, "choose a role that fits the scenario") },
        { label: "Skill to train", value: settingValue(form.theme, "choose a skill that suits the role") },
        { label: "Setting", value: settingValue(form.setting, "choose a setting that fits the role") },
        { label: "Difficulty", value: settingValue(form.difficulty, "choose a level") },
        { label: "Stakes", value: settingValue(form.stakes, "choose stakes that fit the scenario") },
        { label: "Your situation", value: form.user_context },
        { label: "Custom instructions from the user", value: form.custom_instructions },
        { label: "Number of scenes", value: String(scenes) },
      ],
      schema: startOutputSchema,
      toolName: "return_scenario_opening",
      toolDescription: "Return the resolved settings, the scenario blueprint, the opening scene, and its options.",
      temperature: OPENING_TEMPERATURE,
      tier: "light",
    });

    // A setting the user chose is kept exactly. The model's pick is used only where the user chose Random.
    const scenario: ScenarioRecord = {
      id: scenarioId,
      role: form.role === RANDOM_CHOICE ? data.resolved.role : form.role,
      theme: form.theme === RANDOM_CHOICE ? data.resolved.theme : form.theme,
      setting: form.setting === RANDOM_CHOICE ? data.resolved.setting : form.setting,
      difficulty: form.difficulty === RANDOM_CHOICE ? data.resolved.difficulty : form.difficulty,
      stakes: form.stakes === RANDOM_CHOICE ? data.resolved.stakes : form.stakes,
      max_scenes: scenes,
      custom_instructions: form.custom_instructions,
      blueprint: data.blueprint,
    };

    return {
      scenario,
      scene: { ...data.scene, difficulty_adjustment: null },
      options: data.options,
      custom_option_prompt: data.custom_option_prompt,
      status: "success",
    };
  });
}

/** Coach feedback on a draft. Nothing is recorded and the story does not move. */
export async function reviewDraftAction(input: ReviewRequest): Promise<ActionResult<ReviewResponse>> {
  return safeAction(async () => {
    const request = parse(ReviewRequestSchema, input, "Invalid review request");
    const { picked, choice, approach, tradeoff } = resolveChoice(request);

    const data = await generate({
      instructions: REVIEW_INSTRUCTIONS,
      sections: turnSections(request, choice, picked),
      schema: reviewOutputSchema,
      toolName: "return_coach_review",
      toolDescription: "Return the coach's review of the draft choice and reasoning, with scores.",
      temperature: TURN_TEMPERATURE,
      orderRule: REVIEW_ORDER_RULE,
    });

    return { review: coachReview(data, request, choice, approach, tradeoff), status: "success" };
  });
}

/** Commits the choice. Returns the review, the consequences, and the next scene, or the end of the scenario. */
export async function decideAction(input: DecisionRequest): Promise<ActionResult<DecisionResponse>> {
  return safeAction(async () => {
    const request = parse(DecisionRequestSchema, input, "Invalid decision request");
    const { picked, choice, approach, tradeoff } = resolveChoice(request);
    const final = request.scene_number >= request.max_scenes;

    const data = await generate({
      instructions: DECISION_INSTRUCTIONS,
      sections: [
        ...turnSections(request, choice, picked),
        {
          label: "This is the final scene",
          value: final ? "Yes. Set next_scene, next_options, and custom_option_prompt to null." : "No",
        },
      ],
      schema: decisionOutputSchema,
      toolName: "return_decision_review",
      toolDescription: "Return the coach review, the consequences, the next scene (or nulls on the final scene), and the scores.",
      temperature: TURN_TEMPERATURE,
      orderRule: DECISION_ORDER_RULE,
    });

    const review = coachReview(data, request, choice, approach, tradeoff);
    const feedback = {
      ...review,
      immediate_effects: data.immediate_effects,
      delayed_effects: data.delayed_effects,
      hidden_reveal: data.hidden_reveal,
      new_complication: data.new_complication,
    };
    const record: DecisionRecord = {
      scene_number: request.scene_number,
      choice_made: choice,
      approach_type: approach,
      scores: data.scores,
      overall_score: review.overall_score,
      thinking_pattern: data.thinking_pattern,
      key_blind_spot: data.blind_spots[0] ?? "Unknown",
    };
    const history = [...request.history, record];

    if (final) {
      return {
        feedback,
        history,
        complete: true,
        scene: null,
        options: null,
        custom_option_prompt: null,
        status: "success",
      };
    }

    const next = data.next_scene;
    const nextOptions = data.next_options;
    const nextPrompt = data.custom_option_prompt;
    if (!next || !nextOptions || nextPrompt === null) {
      throw new UserFacingError("The coach did not write the next scene. Commit again; your choice and reasoning are kept.");
    }
    return {
      feedback,
      history,
      complete: false,
      scene: {
        scene_narrative: next.scene_narrative,
        decision_point: next.decision_point,
        time_pressure: next.time_pressure,
        difficulty_adjustment: next.difficulty_adjustment.trim() || null,
      },
      options: nextOptions,
      custom_option_prompt: nextPrompt,
      status: "success",
    };
  });
}

/** The progress report across every committed decision of a finished scenario. */
export async function reportAction(input: ReportRequest): Promise<ActionResult<ReportResponse>> {
  return safeAction(async () => {
    const request = parse(ReportRequestSchema, input, "Invalid report request");

    const report = await generate({
      instructions: PROGRESS_INSTRUCTIONS,
      sections: [
        { label: "Skill being trained", value: request.theme },
        { label: "Custom instructions from the user", value: request.custom_instructions },
        { label: "Decisions across the scenario", value: JSON.stringify(request.history, null, 2) },
      ],
      schema: ProgressReportSchema,
      toolName: "return_progress_report",
      toolDescription: "Return the progress report across all scenes of this scenario.",
      temperature: REPORT_TEMPERATURE,
    });
    return { report, status: "success" };
  });
}
