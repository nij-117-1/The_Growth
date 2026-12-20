// src/features/practice/simulator/lib/transcript.ts
/** Pure helpers for the command transcript. The stored history is capped; the prompt sees only the recent tail. */
import type { TranscriptEntry } from "../types";

/** Most entries kept per run. The oldest are dropped first. */
export const MAX_TRANSCRIPT = 200;

/** Entries sent to the model with each command. */
export const PROMPT_TRANSCRIPT_TAIL = 8;

export function appendTranscript(
  entries: readonly TranscriptEntry[],
  entry: TranscriptEntry,
  max: number = MAX_TRANSCRIPT,
): TranscriptEntry[] {
  const next = [...entries, entry];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** A short text view of the last commands, for the model's context. */
export function formatRecentTranscript(entries: readonly TranscriptEntry[], count: number = PROMPT_TRANSCRIPT_TAIL): string {
  const tail = entries.slice(-count);
  if (tail.length === 0) return "";
  return tail
    .map((entry) => {
      const out = [entry.stdout, entry.stderr ? `stderr: ${entry.stderr}` : ""].filter(Boolean).join("\n");
      return `$ ${entry.command}\n${out}\n(exit ${entry.exitCode})`;
    })
    .join("\n\n");
}
