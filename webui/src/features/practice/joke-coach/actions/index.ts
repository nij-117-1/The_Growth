// src/features/practice/joke-coach/actions/index.ts
/**
 * Server Actions for the Joke Coach: write a joke, review a joke, and practice (drill and attempt
 * feedback). Each action is one model call on the server for the signed-in user.
 * "random" and empty custom values are resolved here into a note that tells the model to choose.
 */
"use server";

import type { z } from "zod";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logDone, shortHash } from "../../communication/log";
import { generate } from "../lib/generate";
import { choiceText } from "../lib/choice";
import {
  GENERATE_INSTRUCTIONS,
  PRACTICE_EVALUATE_INSTRUCTIONS,
  PRACTICE_INSTRUCTIONS,
  REVIEW_INSTRUCTIONS,
} from "../lib/prompts";
import {
  GENERATE_ORDER_RULE,
  PRACTICE_FEEDBACK_ORDER_RULE,
  REVIEW_ORDER_RULE,
  generateOutputSchema,
  practiceFeedbackOutputSchema,
  practiceOutputSchema,
  reviewOutputSchema,
} from "../lib/schemas";
import {
  GenerateJokeFormSchema,
  PracticeCoachRequestSchema,
  PracticeEvaluateRequestSchema,
  WorkshopFormSchema,
  type GenerateJokeFormValues,
  type GenerateJokeResponse,
  type JokeReview,
  type PracticeCoachRequest,
  type PracticeCoachResponse,
  type PracticeEvaluateRequest,
  type PracticeFeedback,
  type WorkshopFormValues,
} from "../types";

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new UserFacingError(result.error.issues[0]?.message ?? fallback);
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

export async function generateJokeAction(input: GenerateJokeFormValues): Promise<ActionResult<GenerateJokeResponse>> {
  return safeAction(async () => {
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
      tier: "light",
    });
    return { ...data, status: "success" };
  });
}

/** One call that scores the joke, rewrites it, and predicts the room. */
export async function reviewJokeAction(input: WorkshopFormValues): Promise<ActionResult<JokeReview>> {
  return safeAction(async () => {
    assertValid(WorkshopFormSchema, input, "Invalid joke review request");
    return generate({
      instructions: REVIEW_INSTRUCTIONS,
      sections: [
        { label: "Joke", value: input.joke },
        { label: "Audience", value: choiceText(input.audience, "Not stated: judge for a general audience.") },
        { label: "Venue", value: choiceText(input.venue_type, "Not stated: assume a casual room.") },
        {
          label: "What the rewrite should do",
          value: choiceText(input.improvement_goal, "Not stated: choose what would help this joke most."),
        },
      ],
      schema: reviewOutputSchema,
      toolName: "return_joke_review",
      toolDescription: "Return the review, the stronger version, the likely reaction, and the scores.",
      temperature: 0.5,
      orderRule: REVIEW_ORDER_RULE,
    });
  });
}

/**
 * Starts a drill. With `follow_up` (feedback on the last attempt), the next drill builds on the
 * gaps and the next focus instead of starting from scratch.
 */
export async function practiceCoachAction(input: PracticeCoachRequest): Promise<ActionResult<PracticeCoachResponse>> {
  return safeAction(async () => {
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
      tier: "light",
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
  });
}

/** Scores one attempt at a drill and names the next focus. */
export async function evaluatePracticeAttemptAction(
  input: PracticeEvaluateRequest
): Promise<ActionResult<PracticeFeedback>> {
  const { username } = await validateIdentity();
  return safeAction(async () => {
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
    await logDone(username, `practice:joke:${shortHash(JSON.stringify(input))}`, { source: "practice", area: "people", proof: "session", label: "Joke delivery practice" });
    return data;
  });
}
