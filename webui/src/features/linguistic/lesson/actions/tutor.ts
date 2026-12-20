// src/features/linguistic/lesson/actions/tutor.ts
/**
 * Server Action for one Lesson Tutor turn. The languages come from the learner's saved pair, never
 * from the browser. The caller holds the conversation and sends it back each turn.
 */
"use server";

import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { generateLessonTopic } from "../lib/topic-generate";
import { lessonTutorTurn } from "../lib/tutor";
import {
  LessonTopicRequestSchema,
  LessonTutorTurnRequestSchema,
  type LessonTopicResponse,
  type LessonTutorMessage,
  type LessonTutorTurnResponse,
} from "../types";

/** Suggests a lesson topic with the AI. Nothing is saved; the form shows it for review. */
export async function lessonTopicAction(input: {
  hint: string;
  level: string;
}): Promise<LessonTopicResponse> {
  const check = LessonTopicRequestSchema.safeParse(input);
  if (!check.success) throw new Error("Invalid topic request. Shorten the topic idea to 300 characters or fewer.");
  const pair = await getChosenLanguagePairForCurrentUser();
  return generateLessonTopic({
    hint: check.data.hint,
    level: check.data.level,
    nativeLanguage: pair.nativeLanguage,
    targetLanguage: pair.targetLanguage,
  });
}

export async function lessonTutorTurnAction(input: {
  topic: string;
  level: string;
  additional_instructions: string;
  history: LessonTutorMessage[];
  message: string;
}): Promise<LessonTutorTurnResponse> {
  const check = LessonTutorTurnRequestSchema.safeParse(input);
  if (!check.success) {
    throw new Error("Invalid lesson request. Check the topic, level, and that your answer is 2000 characters or fewer.");
  }
  const pair = await getChosenLanguagePairForCurrentUser();
  const request = check.data;

  return lessonTutorTurn({
    topic: request.topic,
    level: request.level,
    nativeLanguage: pair.nativeLanguage,
    targetLanguage: pair.targetLanguage,
    additionalInstructions: request.additional_instructions,
    history: request.history,
    message: request.message,
  });
}
