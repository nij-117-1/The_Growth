// src/features/linguistic/lesson/lib/tutor.ts
/**
 * Server-only Lesson Tutor turn. One small structured call returns feedback on the learner's last
 * message and the next teaching step. Only the most recent turns are sent, so each call stays small
 * and fast.
 */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { MAX_HISTORY_MESSAGES, type LessonTutorMessage, type LessonTutorTurnResponse } from "../types";
import {
  LESSON_TUTOR_INSTRUCTIONS,
  LESSON_TUTOR_TOOL_DESCRIPTION,
  LESSON_TUTOR_TOOL_NAME,
  lessonTutorSchema,
} from "./prompt";

const TEMPERATURE = 0.6;
const MAX_TOKENS = 1600;

export interface LessonTutorTurn {
  topic: string;
  level: string;
  nativeLanguage: string;
  targetLanguage: string;
  additionalInstructions: string;
  history: LessonTutorMessage[];
  message: string;
}

/** The recent transcript as plain text, for the "Chat history" section. */
function recentTranscript(history: LessonTutorMessage[]): string {
  const recent = history.slice(-MAX_HISTORY_MESSAGES);
  if (recent.length === 0) return "No earlier turns. This is the start of the lesson.";
  return recent
    .filter((item) => item.content.trim() !== "")
    .map((item) => `${item.role === "assistant" ? "Tutor" : "Learner"}: ${item.content.trim()}`)
    .join("\n");
}

export async function lessonTutorTurn(turn: LessonTutorTurn): Promise<LessonTutorTurnResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: LESSON_TUTOR_INSTRUCTIONS,
    sections: [
      { label: "Topic to teach", value: turn.topic },
      { label: "Native language (explanations)", value: turn.nativeLanguage },
      { label: "Target language (being learned)", value: turn.targetLanguage },
      { label: "CEFR level", value: turn.level },
      { label: "Additional instructions", value: turn.additionalInstructions || "None." },
      { label: "Chat history", value: recentTranscript(turn.history) },
      { label: "Learner's latest message", value: turn.message },
    ],
    schema: lessonTutorSchema,
    toolName: LESSON_TUTOR_TOOL_NAME,
    toolDescription: LESSON_TUTOR_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) throw new Error(result.error);
  const { data } = result;
  return {
    message: data.message,
    feedback: data.feedback.trim(),
    phrases: data.phrases
      .map((phrase) => ({ text: phrase.text.trim(), reading: phrase.reading.trim(), meaning: phrase.meaning.trim() }))
      .filter((phrase) => phrase.text && phrase.meaning),
    complete: data.lesson_complete,
    nextTopic: data.lesson_complete ? data.next_topic.trim() : "",
    targetLanguage: turn.targetLanguage,
  };
}
