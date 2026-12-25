// src/features/practice/clarity-trainer/lib/generate.ts
/**
 * Server-only clarity pipelines. Replaces the Python ClarityTrainerService.
 *  - Scenario generation: one forced tool call. A fresh UUID is sent with every request so each
 *    scenario is unique, and the model is run warmer for more variety.
 *  - Evaluation: analysis, then the coach's feedback. No rewrite and no gold standard here.
 *  - Tightened version and gold standard: separate calls, run only when the user asks for them.
 * Each model step is one forced tool call through runStructured. Python's clamps and defaults are
 * applied after validation.
 */
import "server-only";
import type OpenAI from "openai";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { UserFacingError } from "@/lib/action-result";
import { runStructured, type OrderRule, type StructuredInput } from "@/features/ai/lib/structured";
import type {
  CommunicationScenario,
  EvaluateRequest,
  EvaluateResponse,
  GoldStandardRequest,
  GoldStandardResponse,
  RewriteRequest,
  RewriteResponse,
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
import { countWords, SPEAKING_WORDS_PER_SECOND, targetWords } from "./words";
import { analyzerOutput, criticOutput, idealOutput, rewriterOutput, scenarioOutput } from "./schemas";

const TEMPERATURE = 0.4;
/** Higher than evaluation, so the same settings give different scenarios. */
const SCENARIO_TEMPERATURE = 0.9;

type Llm = { client: OpenAI; modelName: string };

/** Fields written before the counts, scores and labels (see schemas.ts). */
const SCENARIO_ORDER: OrderRule = {
  reasoning: [
    "scenario_title",
    "situation",
    "characters",
    "your_goal",
    "constraints",
    "prompt_to_user",
    "channel_used",
    "audience_used",
    "tone_used",
  ],
  numeric: ["difficulty_assigned", "ideal_length_seconds"],
};
const ANALYZER_ORDER: OrderRule = {
  reasoning: ["filler_words", "redundant_phrases", "core_message", "scenario_fit_note"],
  numeric: ["point_first", "verbosity_level", "clarity_score", "goal_achievement", "tone_appropriateness"],
};
const CRITIC_ORDER: OrderRule = {
  reasoning: ["what_worked", "what_to_cut", "what_to_add", "rewrite_suggestion", "one_principle", "coach_message"],
  numeric: ["quality_score"],
};
const REWRITER_ORDER: OrderRule = {
  reasoning: ["rewritten_response", "why_better"],
  numeric: [],
};
const IDEAL_ORDER: OrderRule = {
  reasoning: ["ideal_opening", "ideal_full_response", "why_ideal"],
  numeric: [],
};

/** Runs one model step and returns its data, or throws the readable error. */
async function step<T extends z.ZodType>(
  llm: Llm,
  options: Omit<StructuredInput<T>, "client" | "modelName" | "temperature">,
  temperature: number = TEMPERATURE,
): Promise<z.output<T>> {
  const result = await runStructured({ client: llm.client, modelName: llm.modelName, temperature, ...options });
  if (!result.ok) throw new UserFacingError(result.error);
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
    `Point stated first: ${analysis.point_first ? "yes" : "no"}, ` +
    `Goal Achievement: ${(analysis.goal_achievement * 100).toFixed(0)}%, ` +
    `Tone Fit: ${(analysis.tone_appropriateness * 100).toFixed(0)}%, ` +
    `Fillers: ${fillers}, ` +
    `Core message: '${analysis.core_message}'. ` +
    `Context fit: ${analysis.scenario_fit_note}`
  );
}

/** What every coaching step needs to know about the scenario, so none judges without the goal. */
function scenarioSections(scenario: CommunicationScenario) {
  return [
    { label: "Scenario title", value: scenario.title },
    { label: "Situation", value: scenario.situation },
    { label: "Goal", value: scenario.goal },
    {
      label: "Constraints",
      value: scenario.constraints.length ? scenario.constraints.map((item) => `- ${item}`).join("\n") : "None",
    },
    {
      label: "Audience, channel and tone",
      value: [scenario.audience, scenario.channel, scenario.tone].filter(Boolean).join("; ") || "Not set",
    },
    { label: "Target length", value: `About ${targetWords(scenario.ideal_length_seconds)} words` },
  ];
}

/** Shows a setting as the model should read it: the chosen value, or a note that it is free. */
function settingValue(value: string | undefined, randomNote: string): string {
  return value ? value : randomNote;
}

/** Generates one communication practice scenario. The client saves it and sends it back for evaluation. */
export async function generateCommunicationScenario(input: ScenarioRequest): Promise<ScenarioResponse> {
  const llm = await getLlmForCurrentUser({ tier: "light" });
  // A new ID for every request. It is shown to the model and stored on the scenario.
  const scenarioId = globalThis.crypto.randomUUID();
  const data = await step(
    llm,
    {
      instructions: SCENARIO_INSTRUCTIONS,
      sections: [
        { label: "Scenario ID (unique; use it as the seed for every detail)", value: scenarioId },
        { label: "Desired difficulty", value: settingValue(input.difficulty, "Random: choose any level") },
        { label: "Desired scenario type", value: settingValue(input.category, "Random: choose any type") },
        { label: "Audience (who the user speaks to)", value: settingValue(input.audience, "Random: choose any") },
        { label: "Channel", value: settingValue(input.channel, "Random: choose any channel") },
        { label: "Tone", value: settingValue(input.tone, "Random: choose any tone") },
        { label: "Stakes", value: settingValue(input.stakes, "Random: choose any stakes") },
        {
          label: "Ideal spoken length",
          value: input.time_limit_seconds
            ? `About ${input.time_limit_seconds} seconds`
            : "Random: choose 30 to 120 seconds",
        },
        { label: "User's real situation", value: input.real_situation || "Not given: invent one" },
        { label: "User's role or industry", value: input.user_context || "Not given: choose any" },
      ],
      schema: scenarioOutput,
      orderRule: SCENARIO_ORDER,
      toolName: "return_communication_scenario",
      toolDescription: "Return the scenario first, then its settings, assigned difficulty and ideal length.",
    },
    SCENARIO_TEMPERATURE,
  );

  const scenario: CommunicationScenario = {
    id: scenarioId,
    title: data.scenario_title,
    situation: data.situation,
    characters: data.characters,
    goal: data.your_goal,
    constraints: data.constraints,
    prompt_to_user: data.prompt_to_user,
    // The requested length wins when the user chose one; otherwise the model's estimate.
    ideal_length_seconds: input.time_limit_seconds ?? nonNegInt(data.ideal_length_seconds),
    difficulty: data.difficulty_assigned,
    channel: data.channel_used,
    audience: data.audience_used,
    tone: data.tone_used,
  };
  return { scenario, status: "success" };
}

/** Evaluates one response: analysis first, then the coach's feedback. The gold standard is separate. */
export async function evaluateCommunicationResponse(input: EvaluateRequest): Promise<EvaluateResponse> {
  const llm = await getLlmForCurrentUser();
  const { scenario, user_response: response } = input;

  const analysis = await step(llm, {
    instructions: ANALYZER_INSTRUCTIONS,
    sections: [...scenarioSections(scenario), { label: "User's response", value: response }],
    schema: analyzerOutput,
    orderRule: ANALYZER_ORDER,
    toolName: "return_response_analysis",
    toolDescription: "Return the filler words, core message and fit first, then the counts and scores.",
  });

  // The critic reads the analysis, so it runs after it.
  const critic = await step(llm, {
    instructions: CRITIC_INSTRUCTIONS,
    sections: [
      ...scenarioSections(scenario),
      { label: "User's response", value: response },
      { label: "Analysis summary", value: analysisSummary(analysis) },
    ],
    schema: criticOutput,
    orderRule: CRITIC_ORDER,
    toolName: "return_coach_feedback",
    toolDescription: "Return the coach feedback first, then the quality score.",
  });

  return {
    scenario,
    user_response: response,
    analysis: {
      verbosity: analysis.verbosity_level,
      // Counted here: models miscount, and the writing box uses the same count.
      word_count: countWords(response),
      point_first: analysis.point_first,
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
    status: "success",
  };
}

/** The ideal response for a scenario. Runs only when the user asks for it. */
export async function generateGoldStandard(input: GoldStandardRequest): Promise<GoldStandardResponse> {
  const llm = await getLlmForCurrentUser();
  const { scenario } = input;

  const ideal = await step(llm, {
    instructions: IDEAL_INSTRUCTIONS,
    sections: scenarioSections(scenario),
    schema: idealOutput,
    orderRule: IDEAL_ORDER,
    toolName: "return_ideal_response",
    toolDescription: "Return the ideal response, then the reasons.",
  });

  return {
    gold_standard: {
      opening: ideal.ideal_opening,
      full_response: ideal.ideal_full_response,
      why_ideal: ideal.why_ideal,
      word_count: countWords(ideal.ideal_full_response),
      seconds: Math.round(countWords(ideal.ideal_full_response) / SPEAKING_WORDS_PER_SECOND),
    },
    status: "success",
  };
}

/** Tightened version of one response. Runs only when the user asks for it. */
export async function rewriteCommunicationResponse(input: RewriteRequest): Promise<RewriteResponse> {
  const llm = await getLlmForCurrentUser({ tier: "light" });
  const { scenario, user_response: response } = input;

  const rewrite = await step(llm, {
    instructions: REWRITER_INSTRUCTIONS,
    sections: [
      { label: "Scenario context", value: `Situation: ${scenario.situation}. Goal: ${scenario.goal}.` },
      { label: "User's original response", value: response },
      { label: "Core message to preserve", value: input.core_message },
    ],
    schema: rewriterOutput,
    orderRule: REWRITER_ORDER,
    toolName: "return_concise_rewrite",
    toolDescription: "Return the rewrite, then the reasons.",
  });

  const originalWords = countWords(response);
  const newWords = countWords(rewrite.rewritten_response);
  return {
    better_version: {
      rewritten: rewrite.rewritten_response,
      original_words: originalWords,
      new_words: newWords,
      percent_reduced: originalWords ? clamp(((originalWords - newWords) / originalWords) * 100, 0, 100) : 0,
      why_better: rewrite.why_better,
    },
    status: "success",
  };
}
