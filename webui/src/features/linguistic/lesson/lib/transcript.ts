/** Pure helpers over a lesson transcript: the phrases taught so far, and the Markdown export. */
import type { LessonPhrase, LessonTutorUiMessage } from "../types";

export interface TaughtPhrase extends LessonPhrase {
  targetLanguage?: string;
}

/** Every phrase taught in the lesson, first occurrence only, in teaching order. */
export function collectPhrases(messages: LessonTutorUiMessage[]): TaughtPhrase[] {
  const seen = new Map<string, TaughtPhrase>();
  for (const message of messages) {
    for (const phrase of message.phrases ?? []) {
      const key = phrase.text.toLowerCase();
      if (!seen.has(key)) seen.set(key, { ...phrase, targetLanguage: message.targetLanguage });
    }
  }
  return [...seen.values()];
}

/** The lesson as a Markdown document: the phrases to review first, then the conversation. */
export function lessonToMarkdown(topic: string, level: string, messages: LessonTutorUiMessage[]): string {
  const parts = [`# Lesson: ${topic}`, `Level ${level}. AI-generated; check anything you rely on.`];
  const phrases = collectPhrases(messages);
  if (phrases.length > 0) {
    parts.push("## Phrases to review", phrases.map((p) => `- **${p.text}**${p.reading ? ` (${p.reading})` : ""}: ${p.meaning}`).join("\n"));
  }
  parts.push("## Conversation");
  for (const message of messages) {
    if (message.role === "user") {
      parts.push(`**You:** ${message.content}`);
    } else {
      if (message.feedback) parts.push(`**Feedback:** ${message.feedback}`);
      parts.push(`**Tutor:**\n\n${message.content}`);
    }
  }
  return `${parts.join("\n\n")}\n`;
}
