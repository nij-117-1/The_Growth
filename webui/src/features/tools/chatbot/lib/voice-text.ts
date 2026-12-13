// src/features/tools/chatbot/lib/voice-text.ts
/** Puts a voice transcript into the message draft. Pure functions only. */

export function appendTranscript(draft: string, transcript: string): string {
  const text = transcript.trim();
  if (!text) return draft;
  const head = draft.trimEnd();
  return head ? `${head} ${text}` : text;
}
