// src/features/linguistic/lesson/actions/generate.ts
/**
 * Server Action for the scaffolded language lesson (replaces POST /linguistic/lesson/generate).
 * Generates a scaffolded AI language lesson based on user profile and theme.
 * A fresh seed is generated when the user leaves the seed blank.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { LessonFormSchema, type LessonFormValues, type LessonResponse } from "../types";
import {
  LESSON_TOOL_DESCRIPTION,
  LESSON_TOOL_NAME,
  lessonInstructions,
  lessonOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;

export async function lessonGenerateAction(
  input: LessonFormValues
): Promise<LessonResponse> {
  const check = LessonFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid lesson request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  const values = check.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: lessonInstructions,
    sections: [
      { label: "Native language", value: values.native_language },
      { label: "Target language", value: values.target_language },
      { label: "Current level", value: values.current_level },
      { label: "Last lesson summary", value: values.last_lesson_summary },
      { label: "Learning focus", value: values.learning_focus },
      { label: "Complexity weight", value: values.complexity_weight },
      { label: "Seed", value: values.seed || `lesson_${Date.now()}` },
      { label: "User custom instruction", value: values.user_custom_instruction },
    ],
    schema: lessonOutputSchema,
    toolName: LESSON_TOOL_NAME,
    toolDescription: LESSON_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);

  const data = result.data;
  return {
    header: data.lesson_header,
    comparative_analysis: data.comparative_analysis,
    deep_dive: data.concept_deep_dive,
    vocabulary: data.thematic_vocabulary,
    practice: data.practice_suite,
    nuance: data.cultural_nuance,
    homework: data.homework_mission,
  };
}
