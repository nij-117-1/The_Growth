/**
 * Server Actions for the Lesson Tutor. The languages come from the learner's saved pair, never
 * from the browser. The caller holds the conversation and sends it back each turn.
 */
"use server";

import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { generateLessonTopic } from "../lib/topic-generate";
import { lessonTutorTurn } from "../lib/tutor";
import {
  LessonTopicRequestSchema,
  LessonTutorTurnRequestSchema,
  type LessonResult,
  type LessonTopicResponse,
  type LessonTutorMessage,
  type LessonTutorTurnResponse,
} from "../types";

async function attempt<T>(task: () => Promise<T>): Promise<LessonResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The AI request failed. Try again." };
  }
}

/** Suggests a lesson topic with the AI. Nothing is saved; the form shows it for review. */
export async function lessonTopicAction(input: {
  hint: string;
  level: string;
}): Promise<LessonResult<LessonTopicResponse>> {
  const check = LessonTopicRequestSchema.safeParse(input);
  if (!check.success) return { ok: false, error: "Shorten the topic to 300 characters or fewer." };
  return attempt(async () => {
    const pair = await getChosenLanguagePairForCurrentUser();
    return generateLessonTopic({
      hint: check.data.hint,
      level: check.data.level,
      nativeLanguage: pair.nativeLanguage,
      targetLanguage: pair.targetLanguage,
    });
  });
}

export async function lessonTutorTurnAction(input: {
  topic: string;
  level: string;
  additional_instructions: string;
  history: LessonTutorMessage[];
  message: string;
}): Promise<LessonResult<LessonTutorTurnResponse>> {
  const check = LessonTutorTurnRequestSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: "Check the topic (200 characters) and your answer (2000 characters), then try again." };
  }
  const request = check.data;
  return attempt(async () => {
    const pair = await getChosenLanguagePairForCurrentUser();
    return lessonTutorTurn({
      topic: request.topic,
      level: request.level,
      nativeLanguage: pair.nativeLanguage,
      targetLanguage: pair.targetLanguage,
      additionalInstructions: [pair.goal && `Learner's goal: ${pair.goal}`, request.additional_instructions].filter(Boolean).join("\n"),
      history: request.history,
      message: request.message,
    });
  });
}
