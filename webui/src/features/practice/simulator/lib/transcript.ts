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

/**
 * Keeps the layout of terminal-like replies. Markdown joins lines and collapses spaces, which breaks
 * tables and logs that the model returned without a code fence (including replies already stored).
 */
export function displayOutput(output: string): string {
  if (!output.trim()) return "(no reply)";
  if (output.includes("```")) return output;
  const lines = output.split("\n").filter((line) => line.trim());
  // Markdown lists and tables lay themselves out.
  if (lines.every((line) => /^\s*([-*+|>]|\d+\.)\s/.test(line) || line.trim().startsWith("|"))) return output;
  const columns = lines.filter((line) => /\S(\t| {2,})\S/.test(line)).length;
  const terminal = lines.some((line) => /^(\$ |Error from server|[-d][-rwx]{9}\s)/.test(line));
  return columns >= 2 || terminal ? "```text\n" + output.replace(/\n+$/, "") + "\n```" : output;
}
