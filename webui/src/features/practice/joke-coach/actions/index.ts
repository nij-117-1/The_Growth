// src/features/practice/joke-coach/actions/index.ts
/**
 * Server Actions for the Joke Coach: generate, evaluate, rewrite, classify, practice (drill and
 * attempt feedback), and simulate-crowd. The backend was stateless, so each action is one model
 * call on the server for the signed-in user. Temperatures match the Python service per method.
 * "random" and empty custom values are resolved here into a note that tells the model to choose.
 */
"use server";

import type { z } from "zod";
import { generate } from "../lib/generate";
import { choiceText } from "../lib/choice";
import {
  CLASSIFY_INSTRUCTIONS,
  CROWD_INSTRUCTIONS,
  EVALUATE_INSTRUCTIONS,
  GENERATE_INSTRUCTIONS,
  PRACTICE_EVALUATE_INSTRUCTIONS,
  PRACTICE_INSTRUCTIONS,
  REWRITE_INSTRUCTIONS,
} from "../lib/prompts";
import {
  CLASSIFY_ORDER_RULE,
  CROWD_ORDER_RULE,
  EVALUATE_ORDER_RULE,
  GENERATE_ORDER_RULE,
  PRACTICE_FEEDBACK_ORDER_RULE,
  classifyOutputSchema,
  crowdOutputSchema,
  evaluateOutputSchema,
  generateOutputSchema,
  practiceFeedbackOutputSchema,
  practiceOutputSchema,
  rewriteOutputSchema,
} from "../lib/schemas";
import {
  ClassifyJokeFormSchema,
  CrowdSimulationFormSchema,
  EvaluateJokeFormSchema,
  GenerateJokeFormSchema,
  PracticeCoachRequestSchema,
  PracticeEvaluateRequestSchema,
  RewriteJokeFormSchema,
  type ClassifyJokeFormValues,
  type ClassifyJokeResponse,
  type CrowdSimulationFormValues,
  type CrowdSimulationResponse,
  type EvaluateJokeFormValues,
  type EvaluateJokeResponse,
  type GenerateJokeFormValues,
  type GenerateJokeResponse,
  type PracticeCoachRequest,
  type PracticeCoachResponse,
  type PracticeEvaluateRequest,
  type PracticeFeedback,
  type RewriteJokeFormValues,
  type RewriteJokeResponse,
} from "../types";

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? fallback);
}

/**
 * A fresh ID for each creative request. The model cannot draw random numbers, so this is a
 * nudge toward a new angle, not a seed: the same inputs still vary between calls.
 */
function variationSection(): { label: string; value: string } {
  return {
    label: "Variation ID",
    value: `${globalThis.crypto.randomUUID()} (unique to this request. Use it to pick a fresh angle, not the most obvious one.)`,
  };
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
      { label: "Topic", value: choiceText(input.topic, "Random: pick any everyday topic that suits a joke.") },
      { label: "Joke style", value: choiceText(input.joke_style, "Random: choose the style that fits the topic best.") },
      { label: "Audience", value: choiceText(input.audience, "Random: choose a general audience.") },
      variationSection(),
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
      {
        label: "Intended audience",
        value: choiceText(input.intended_audience, "Random: judge it for a general audience."),
      },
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
      {
        label: "Improvement goal",
        value: choiceText(input.improvement_goal, "Random: choose the goal that would help this joke most."),
      },
      {
        label: "Target audience",
        value: choiceText(input.target_audience, "Random: choose a general audience."),
      },
      variationSection(),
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

/**
 * Starts a drill. With `follow_up` (feedback on the last attempt), the next drill builds on the
 * gaps and the next focus instead of starting from scratch.
 */
export async function practiceCoachAction(input: PracticeCoachRequest): Promise<PracticeCoachResponse> {
  assertValid(PracticeCoachRequestSchema, input, "Invalid practice session request");
  const followUp = input.follow_up;
  const data = await generate({
    instructions: PRACTICE_INSTRUCTIONS,
    sections: [
      {
        label: "Current skill level",
        value: choiceText(input.current_skill_level, "Random: choose a level that suits a comedian at any stage."),
      },
      {
        label: "Practice focus",
        value: choiceText(input.practice_focus, "Random: choose the focus that would help most right now."),
      },
      { label: "User's joke", value: input.user_joke },
      { label: "Session goal", value: input.session_goal },
      variationSection(),
      ...(followUp
        ? [
            { label: "Previous drill", value: followUp.drill_prompt },
            { label: "Previous attempt", value: followUp.attempt },
            {
              label: "Feedback on the previous attempt",
              value: [
                `Score: ${followUp.score}/10`,
                "Gaps:",
                ...(followUp.gaps.length > 0 ? followUp.gaps.map((gap) => `- ${gap}`) : ["- none noted"]),
                `Next focus: ${followUp.next_focus || "not given"}`,
              ].join("\n"),
            },
            {
              label: "Instructions for this drill",
              value:
                "This is the next drill after the attempt above. Build it on the gaps and the next focus. Make it a step up, not a repeat of the previous drill.",
            },
          ]
        : []),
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

/** Scores one attempt at a drill and names the next focus. */
export async function evaluatePracticeAttemptAction(
  input: PracticeEvaluateRequest
): Promise<PracticeFeedback> {
  assertValid(PracticeEvaluateRequestSchema, input, "Invalid practice attempt");
  const data = await generate({
    instructions: PRACTICE_EVALUATE_INSTRUCTIONS,
    sections: [
      { label: "Exercise type", value: input.exercise_type },
      { label: "Exercise instructions", value: input.exercise_instructions },
      { label: "Drill", value: input.drill_prompt },
      {
        label: "Success criteria",
        value: input.success_criteria.map((item) => `- ${item}`).join("\n"),
      },
      { label: "Joke to practice with", value: input.practice_joke ?? undefined },
      {
        label: "Current skill level",
        value: choiceText(input.skill_level, "Random: judge against a comedian at any stage."),
      },
      {
        label: "Practice focus",
        value: choiceText(input.practice_focus, "Random: judge against the most useful focus for this drill."),
      },
      { label: "User's attempt", value: input.attempt },
    ],
    schema: practiceFeedbackOutputSchema,
    toolName: "return_practice_feedback",
    toolDescription: "Return strengths, gaps, feedback, the next focus, and a 0 to 10 score for the attempt.",
    temperature: 0.3,
    orderRule: PRACTICE_FEEDBACK_ORDER_RULE,
  });
  return data;
}

export async function simulateCrowdAction(input: CrowdSimulationFormValues): Promise<CrowdSimulationResponse> {
  assertValid(CrowdSimulationFormSchema, input, "Invalid crowd simulation request");
  const data = await generate({
    instructions: CROWD_INSTRUCTIONS,
    sections: [
      { label: "Joke", value: input.joke },
      {
        label: "Venue type",
        value: choiceText(input.venue_type, "Random: choose any venue type that suits the joke."),
      },
      {
        label: "Audience demographic",
        value: choiceText(input.audience_demographic, "Random: choose a plausible audience for this joke."),
      },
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
