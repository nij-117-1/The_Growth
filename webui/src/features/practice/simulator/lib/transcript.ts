// src/features/practice/simulator/lib/transcript.ts
/** Pure helpers for the conversation transcript. The stored history is capped; the prompt sees a tail. */
import type { TranscriptEntry } from "../types";

/** Most entries kept per run. The oldest are dropped first. */
export const MAX_TRANSCRIPT = 200;

/** Entries sent to the model with each learner input. */
export const PROMPT_TRANSCRIPT_TAIL = 8;

/** Entries sent to the model with a goal check, which needs the whole attempt. */
export const CHECK_TRANSCRIPT_TAIL = 40;

export function appendTranscript(
  entries: readonly TranscriptEntry[],
  entry: TranscriptEntry,
  max: number = MAX_TRANSCRIPT,
): TranscriptEntry[] {
  const next = [...entries, entry];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** A text view of the last exchanges, for the model's context. */
export function formatRecentTranscript(entries: readonly TranscriptEntry[], count: number = PROMPT_TRANSCRIPT_TAIL): string {
  const tail = entries.slice(-count);
  if (tail.length === 0) return "";
  return tail
    .map((entry) => `Learner:\n${entry.input}\n\nSystem:\n${entry.output || "(no output)"}`)
    .join("\n\n---\n\n");
}
