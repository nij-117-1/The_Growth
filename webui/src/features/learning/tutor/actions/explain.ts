// src/features/learning/tutor/actions/explain.ts
/**
 * Server Action for the Adaptive Tutor. Generates an explanation tailored to a
 * student's level, learning style, and current scenario, using the signed-in
 * user's model profile. Port of the Python AdaptiveTutorSignature.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  TutorFormSchema,
  TutorRequestSchema,
  type TutorFormValues,
  type TutorRequest,
  type TutorResponse,
} from "../types";
import { parseOrThrow } from "../lib/parse";
import { learningStyleOptions } from "../lib/options";
import { resolveChoice } from "@/lib/random-choice";

const TEMPERATURE = 0.1;

const instructions = `You are an adaptive tutor. Tailor your explanation to the student's level,
learning style and current scenario, using the supplied persona.

Fields you receive:
- Persona: the persona and pedagogical rules to follow (for example the Socratic method).
- Student question: the student's specific question or struggle.
- Student level: for example Toddler, High School, Expert, or Non-native Speaker.
- Learning style: the preferred framing (for example metaphors, core logic, or hands-on examples).
- Current scenario: the context of learning (for example "preparing for an exam").
- Previous interaction: earlier turns with this student, if any.
- Previous lesson: the context of the previous lesson, if any.

Fields you write:
- adapted_explanation: the teaching content, tailored specifically to the student's level.
- concept_analogy: one specific metaphor or "mental hook" that helps the student remember. Use an empty string if none fits.
- tutor_feedback: a conversational response to the student that ends with a nudge or a question.`;

const adaptiveTutorSchema = z.object({
  adapted_explanation: z.string(),
  concept_analogy: z.string().nullable(),
  tutor_feedback: z.string(),
});

export async function tutorExplainAction(
  input: TutorFormValues
): Promise<TutorResponse> {
  parseOrThrow(TutorFormSchema, input, "Invalid tutor request");

  const payload: TutorRequest = {
    system_prompt: input.system_prompt,
    user_query: input.user_query,
    student_level: input.student_level,
    // Random becomes one real style, so the saved response shows the style that was used.
    learning_style: resolveChoice(input.learning_style, learningStyleOptions),
    current_scenario: input.current_scenario,
    ...(input.last_topic_taught.trim()
      ? { last_topic_taught: input.last_topic_taught.trim() }
      : {}),
  };
  parseOrThrow(TutorRequestSchema, payload, "Invalid tutor payload");

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions,
    sections: [
      { label: "Persona", value: payload.system_prompt },
      { label: "Student question", value: payload.user_query },
      { label: "Student level", value: payload.student_level },
      { label: "Learning style", value: payload.learning_style },
      { label: "Current scenario", value: payload.current_scenario },
      { label: "Previous interaction", value: undefined },
      { label: "Previous lesson", value: payload.last_topic_taught },
    ],
    schema: adaptiveTutorSchema,
    toolName: "explain_adaptively",
    toolDescription:
      "Return the adapted explanation, the concept analogy, and the tutor feedback for the student.",
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);

  return {
    adapted_explanation: result.data.adapted_explanation,
    concept_analogy: result.data.concept_analogy ?? "",
    tutor_feedback: result.data.tutor_feedback,
  };
}
