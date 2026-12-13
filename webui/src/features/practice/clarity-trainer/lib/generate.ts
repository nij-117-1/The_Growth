// src/features/practice/clarity-trainer/lib/generate.ts
/**
 * Server-only clarity pipelines. Replaces the Python ClarityTrainerService: scenario generation,
 * and the evaluation chain (analysis, then critic, rewrite and gold standard). Each model step is
 * one forced tool call through runStructured. Python's clamps and defaults are applied after validation.
 */
import "server-only";
import type OpenAI from "openai";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule, type StructuredInput } from "@/features/ai/lib/structured";
import type {
  CommunicationScenario,
  EvaluateRequest,
  EvaluateResponse,
  ScenarioRequest,
  ScenarioResponse,
} from "../types";
import {
  ANALYZER_INSTRUCTIONS,
  CRITIC_INSTRUCTIONS,
  IDEAL_INSTRUCTIONS,
  REWRITER_INSTRUCTIONS,
  SCENARIO_INSTRUCTIONS,
} from "./instructions";
import { analyzerOutput, criticOutput, idealOutput, rewriterOutput, scenarioOutput } from "./schemas";

const TEMPERATURE = 0.4;

type Llm = { client: OpenAI; modelName: string };

/** Fields written before the counts, scores and labels (see schemas.ts). */
const SCENARIO_ORDER: OrderRule = {
  reasoning: ["scenario_title", "situation", "characters", "your_goal", "constraints", "prompt_to_user"],
  numeric: ["difficulty_assigned", "ideal_length_seconds"],
};
const ANALYZER_ORDER: OrderRule = {
  reasoning: ["filler_words", "redundant_phrases", "core_message", "scenario_fit_note"],
  numeric: ["word_count", "verbosity_level", "clarity_score", "goal_achievement", "tone_appropriateness"],
};
const CRITIC_ORDER: OrderRule = {
  reasoning: ["what_worked", "what_to_cut", "what_to_add", "rewrite_suggestion", "one_principle", "coach_message"],
  numeric: ["quality_score"],
};
const REWRITER_ORDER: OrderRule = {
  reasoning: ["rewritten_response", "why_better"],
  numeric: ["original_words", "new_words", "percent_cut"],
};
const IDEAL_ORDER: OrderRule = {
  reasoning: ["ideal_opening", "ideal_full_response", "why_ideal"],
  numeric: ["word_count", "estimated_seconds"],
};

/** Runs one model step and returns its data, or throws the readable error. */
async function step<T extends z.ZodType>(
  llm: Llm,
  options: Omit<StructuredInput<T>, "client" | "modelName" | "temperature">,
): Promise<z.output<T>> {
  const result = await runStructured({ client: llm.client, modelName: llm.modelName, temperature: TEMPERATURE, ...options });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Python int coercion, floored at zero. */
function nonNegInt(value: number): number {
  return Math.max(0, Math.trunc(value));
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** Plain-text summary of the analysis, passed to the critic. Same wording as the Python version. */
function analysisSummary(analysis: z.output<typeof analyzerOutput>): string {
  const fillers = analysis.filler_words.join(", ") || "none";
  return (
    `Verbosity: ${analysis.verbosity_level}, ` +
    `Clarity: ${analysis.clarity_score}, ` +
    `Words: ${analysis.word_count}, ` +
    `Goal Achievement: ${(analysis.goal_achievement * 100).toFixed(0)}%, ` +
    `Tone Fit: ${(analysis.tone_appropriateness * 100).toFixed(0)}%, ` +
    `Fillers: ${fillers}, ` +
    `Core message: '${analysis.core_message}'. ` +
    `Context fit: ${analysis.scenario_fit_note}`
  );
}

/** Generates one communication practice scenario. The client saves it and sends it back for evaluation. */
export async function generateCommunicationScenario(input: ScenarioRequest): Promise<ScenarioResponse> {
  const llm = await getLlmForCurrentUser();
  const data = await step(llm, {
    instructions: SCENARIO_INSTRUCTIONS,
    sections: [
      { label: "Desired difficulty", value: input.difficulty ?? "Random: choose any level" },
      { label: "Desired scenario type", value: input.category ?? "Random: choose any type" },
      { label: "User's role or industry", value: input.user_context },
    ],
    schema: scenarioOutput,
    orderRule: SCENARIO_ORDER,
    toolName: "return_communication_scenario",
    toolDescription: "Return the scenario first, then its assigned difficulty and ideal length.",
  });

  const scenario: CommunicationScenario = {
    title: data.scenario_title,
    situation: data.situation,
    characters: data.characters,
    goal: data.your_goal,
    constraints: data.constraints,
    prompt_to_user: data.prompt_to_user,
    ideal_length_seconds: nonNegInt(data.ideal_length_seconds),
    difficulty: data.difficulty_assigned,
  };
  return { scenario, status: "success" };
}

/** Runs the full evaluation: analysis first, then critic, rewrite and gold standard (in parallel). */
export async function evaluateCommunicationResponse(input: EvaluateRequest): Promise<EvaluateResponse> {
  const llm = await getLlmForCurrentUser();
  const { scenario, user_response: response } = input;

  const analysis = await step(llm, {
    instructions: ANALYZER_INSTRUCTIONS,
    sections: [
      { label: "Scenario title", value: scenario.title },
      { label: "Situation", value: scenario.situation },
      { label: "Their goal", value: scenario.goal },
      { label: "User's response", value: response },
    ],
    schema: analyzerOutput,
    orderRule: ANALYZER_ORDER,
    toolName: "return_response_analysis",
    toolDescription: "Return the filler words, core message and fit first, then the counts and scores.",
  });

  const [critic, rewrite, ideal] = await Promise.all([
    step(llm, {
      instructions: CRITIC_INSTRUCTIONS,
      sections: [
        { label: "Scenario title", value: scenario.title },
        { label: "Situation", value: scenario.situation },
        { label: "User's response", value: response },
        { label: "Analysis summary", value: analysisSummary(analysis) },
      ],
      schema: criticOutput,
      orderRule: CRITIC_ORDER,
      toolName: "return_coach_feedback",
      toolDescription: "Return the coach feedback first, then the quality score.",
    }),
    step(llm, {
      instructions: REWRITER_INSTRUCTIONS,
      sections: [
        { label: "Scenario context", value: `Situation: ${scenario.situation}. Goal: ${scenario.goal}.` },
        { label: "User's original response", value: response },
        { label: "Core message to preserve", value: analysis.core_message },
      ],
      schema: rewriterOutput,
      orderRule: REWRITER_ORDER,
      toolName: "return_concise_rewrite",
      toolDescription: "Return the rewrite and the reasons first, then the word counts.",
    }),
    step(llm, {
      instructions: IDEAL_INSTRUCTIONS,
      sections: [
        { label: "Scenario title", value: scenario.title },
        { label: "Situation", value: scenario.situation },
        { label: "Goal", value: scenario.goal },
        {
          label: "Constraints to address",
          value: scenario.constraints.length ? scenario.constraints.map((item) => `- ${item}`).join("\n") : "None",
        },
      ],
      schema: idealOutput,
      orderRule: IDEAL_ORDER,
      toolName: "return_ideal_response",
      toolDescription: "Return the ideal response and the reasons first, then the length figures.",
    }),
  ]);

  return {
    scenario,
    user_response: response,
    analysis: {
      verbosity: analysis.verbosity_level,
      word_count: nonNegInt(analysis.word_count),
      filler_words: analysis.filler_words,
      redundant_phrases: analysis.redundant_phrases,
      clarity: analysis.clarity_score,
      goal_achievement: clamp(analysis.goal_achievement, 0, 1),
      tone_fit: clamp(analysis.tone_appropriateness, 0, 1),
      core_message: analysis.core_message,
      scenario_fit_note: analysis.scenario_fit_note,
    },
    feedback: {
      score: clamp(Math.trunc(critic.quality_score), 1, 10),
      what_worked: critic.what_worked,
      what_to_cut: critic.what_to_cut,
      what_to_add: critic.what_to_add,
      rewrite_suggestion: critic.rewrite_suggestion,
      one_principle: critic.one_principle,
      coach_message: critic.coach_message,
    },
    better_version: {
      rewritten: rewrite.rewritten_response,
      original_words: nonNegInt(rewrite.original_words),
      new_words: nonNegInt(rewrite.new_words),
      percent_reduced: clamp(rewrite.percent_cut, 0, 100),
      why_better: rewrite.why_better,
    },
    gold_standard: {
      opening: ideal.ideal_opening,
      full_response: ideal.ideal_full_response,
      why_ideal: ideal.why_ideal,
      word_count: nonNegInt(ideal.word_count),
      seconds: nonNegInt(ideal.estimated_seconds),
    },
    status: "success",
  };
}
