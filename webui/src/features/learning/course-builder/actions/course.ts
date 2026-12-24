// src/features/learning/course-builder/actions/course.ts
/**
 * Server Actions for the Course Builder, built chapter by chapter.
 * coursePlanAction returns only the chapter outline (fast, small). courseChapterAction
 * writes one chapter at a time, when the learner asks for it.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { resolveChoice } from "@/lib/random-choice";
import { explanationStyleOptions } from "@/features/learning/explainer/lib/options";
import { JOURNEY_CHAPTER_INSTRUCTIONS, JOURNEY_PLAN_INSTRUCTIONS } from "@/features/learning/explainer/lib/prompts";
import { journeyChapterOutput, journeyPlanOutput } from "@/features/learning/explainer/lib/schemas";
import { parseInput, runExplainerStep, toActionResult } from "@/features/learning/explainer/lib/run";
import type { ActionResult } from "@/features/learning/explainer/lib/result";
import {
  TutorialChapterBody,
  TutorialChapterRequest,
  TutorialChapterRequestSchema,
  TutorialPlanResponse,
  TutorialRequest,
  TutorialRequestSchema,
} from "@/features/learning/explainer/types";

export async function coursePlanAction(input: TutorialRequest): Promise<ActionResult<TutorialPlanResponse>> {
  return toActionResult(() => planCourse(input));
}

export async function courseChapterAction(input: TutorialChapterRequest): Promise<ActionResult<TutorialChapterBody>> {
  return toActionResult(() => writeCourseChapter(input));
}

async function planCourse(input: TutorialRequest): Promise<TutorialPlanResponse> {
  const parsed = parseInput(TutorialRequestSchema, input, "Invalid tutorial request");
  const style = resolveChoice(parsed.explanation_style, explanationStyleOptions);
  const llm = await getLlmForCurrentUser({ tier: "light" });
  const plan = await runExplainerStep(llm, {
    instructions: JOURNEY_PLAN_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: parsed.topic },
      { label: "Depth level", value: parsed.expertise_level },
      { label: "Explanation style", value: style },
    ],
    schema: journeyPlanOutput,
    toolName: "return_tutorial_plan",
    toolDescription: "Return the chapter outline and the prerequisites for the topic.",
  });
  return { ...plan, explanation_style: style };
}

async function writeCourseChapter(input: TutorialChapterRequest): Promise<TutorialChapterBody> {
  const parsed = parseInput(TutorialChapterRequestSchema, input, "Invalid chapter request");
  const llm = await getLlmForCurrentUser();
  const chapter = await runExplainerStep(llm, {
    instructions: JOURNEY_CHAPTER_INSTRUCTIONS,
    sections: [
      { label: "Topic", value: parsed.topic },
      { label: "Depth level", value: parsed.expertise_level },
      { label: "Explanation style", value: parsed.explanation_style },
      { label: "Chapter outline", value: parsed.outline.map((title, i) => `${i + 1}. ${title}`).join("\n") },
      { label: "Current chapter", value: parsed.outline[parsed.chapter_index] },
      { label: "Learner's request", value: parsed.learner_request },
    ],
    schema: journeyChapterOutput,
    toolName: "return_tutorial_chapter",
    toolDescription: "Return one tutorial chapter: its explanation, key terms, and an analogy.",
  });
  return chapter;
}
