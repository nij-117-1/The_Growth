// src/features/practice/joke-coach/actions/index.ts
/**
 * Server Actions for the Joke Coach: generate, evaluate, rewrite, classify, practice, and
 * simulate-crowd. The backend was stateless, so each action is one model call on the server for
 * the signed-in user. Temperatures match the Python service per method.
 */
"use server";

import type { z } from "zod";
import { generate } from "../lib/generate";
import {
  CLASSIFY_INSTRUCTIONS,
  CROWD_INSTRUCTIONS,
  EVALUATE_INSTRUCTIONS,
  GENERATE_INSTRUCTIONS,
  PRACTICE_INSTRUCTIONS,
  REWRITE_INSTRUCTIONS,
} from "../lib/prompts";
import {
  CLASSIFY_ORDER_RULE,
  CROWD_ORDER_RULE,
  EVALUATE_ORDER_RULE,
  GENERATE_ORDER_RULE,
  classifyOutputSchema,
  crowdOutputSchema,
  evaluateOutputSchema,
  generateOutputSchema,
  practiceOutputSchema,
  rewriteOutputSchema,
} from "../lib/schemas";
import {
  ClassifyJokeFormSchema,
  CrowdSimulationFormSchema,
  EvaluateJokeFormSchema,
  GenerateJokeFormSchema,
  PracticeCoachFormSchema,
  RewriteJokeFormSchema,
  type ClassifyJokeFormValues,
  type ClassifyJokeResponse,
  type CrowdSimulationFormValues,
  type CrowdSimulationResponse,
  type EvaluateJokeFormValues,
  type EvaluateJokeResponse,
  type GenerateJokeFormValues,
  type GenerateJokeResponse,
  type PracticeCoachFormValues,
  type PracticeCoachResponse,
  type RewriteJokeFormValues,
  type RewriteJokeResponse,
} from "../types";

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? fallback);
}

/** Empty optional text from the model becomes null, as the Python coercion did. */
function textOrNull(value: string): string | null {
  return value.trim() ? value.trim() : null;
}

export async function generateJokeAction(input: GenerateJokeFormValues): Promise<GenerateJokeResponse> {
  assertValid(GenerateJokeFormSchema, input, "Invalid joke generation request");
  const data = await generate({
    instructions: GENERATE_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: input.topic },
      { label: "Joke style", value: input.joke_style },
      { label: "Audience", value: input.audience },
    ],
    schema: generateOutputSchema,
    toolName: "return_generated_joke",
    toolDescription: "Return the generated joke with its setup, punchline, humor type, and difficulty.",
    temperature: 0.8,
    orderRule: GENERATE_ORDER_RULE,
  });
  return { ...data, status: "success" };
}

export async function evaluateJokeAction(input: EvaluateJokeFormValues): Promise<EvaluateJokeResponse> {
  assertValid(EvaluateJokeFormSchema, input, "Invalid joke evaluation request");
  const data = await generate({
    instructions: EVALUATE_INSTRUCTIONS,
    sections: [
      { label: "Joke", value: input.joke },
      { label: "Intended audience", value: input.intended_audience },
      { label: "Context", value: input.context },
    ],
    schema: evaluateOutputSchema,
    toolName: "return_joke_evaluation",
    toolDescription: "Return the joke's scores, appropriateness, strengths, weaknesses, and feedback.",
    temperature: 0.3,
    orderRule: EVALUATE_ORDER_RULE,
  });
  return { ...data, status: "success" };
}

export async function rewriteJokeAction(input: RewriteJokeFormValues): Promise<RewriteJokeResponse> {
  assertValid(RewriteJokeFormSchema, input, "Invalid joke rewrite request");
  const data = await generate({
    instructions: REWRITE_INSTRUCTIONS,
    sections: [
      { label: "Original joke", value: input.original_joke },
      { label: "Improvement goal", value: input.improvement_goal },
      { label: "Target audience", value: input.target_audience },
    ],
    schema: rewriteOutputSchema,
    toolName: "return_rewritten_joke",
    toolDescription: "Return the improved joke, its new setup and punchline, and the changes made.",
    temperature: 0.6,
  });
  return { ...data, status: "success" };
}

export async function classifyJokeAction(input: ClassifyJokeFormValues): Promise<ClassifyJokeResponse> {
  assertValid(ClassifyJokeFormSchema, input, "Invalid joke classification request");
  const data = await generate({
    instructions: CLASSIFY_INSTRUCTIONS,
    sections: [{ label: "Joke", value: input.joke }],
    schema: classifyOutputSchema,
    toolName: "return_joke_classification",
    toolDescription: "Return the joke's style, humor mechanism, structure, tags, and practice level.",
    temperature: 0.2,
    orderRule: CLASSIFY_ORDER_RULE,
  });
  return { ...data, status: "success" };
}

export async function practiceCoachAction(input: PracticeCoachFormValues): Promise<PracticeCoachResponse> {
  assertValid(PracticeCoachFormSchema, input, "Invalid practice session request");
  const data = await generate({
    instructions: PRACTICE_INSTRUCTIONS,
    sections: [
      { label: "Current skill level", value: input.current_skill_level },
      { label: "Practice focus", value: input.practice_focus },
      { label: "User's joke", value: input.user_joke },
      { label: "Session goal", value: input.session_goal },
    ],
    schema: practiceOutputSchema,
    toolName: "return_practice_session",
    toolDescription: "Return the practice exercise, its instructions, a drill, and next steps.",
    temperature: 0.5,
  });
  return {
    exercise_type: data.exercise_type,
    exercise_instructions: data.exercise_instructions,
    practice_joke: textOrNull(data.practice_joke),
    drill_prompt: data.drill_prompt,
    success_criteria: data.success_criteria,
    next_steps: data.next_steps,
    status: "success",
  };
}

export async function simulateCrowdAction(input: CrowdSimulationFormValues): Promise<CrowdSimulationResponse> {
  assertValid(CrowdSimulationFormSchema, input, "Invalid crowd simulation request");
  const data = await generate({
    instructions: CROWD_INSTRUCTIONS,
    sections: [
      { label: "Joke", value: input.joke },
      { label: "Venue type", value: input.venue_type },
      { label: "Audience demographic", value: input.audience_demographic },
    ],
    schema: crowdOutputSchema,
    toolName: "return_crowd_simulation",
    toolDescription: "Return the predicted crowd reaction, laugh probability, risks, and delivery advice.",
    temperature: 0.4,
    orderRule: CROWD_ORDER_RULE,
  });
  return {
    predicted_response: data.predicted_response,
    laugh_probability: data.laugh_probability,
    best_delivery_style: data.best_delivery_style,
    potential_risks: data.potential_risks,
    alternative_punchline: textOrNull(data.alternative_punchline),
    crowd_work_opportunity: data.crowd_work_opportunity,
    status: "success",
  };
}
