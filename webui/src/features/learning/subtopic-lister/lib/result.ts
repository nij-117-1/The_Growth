// src/features/learning/subtopic-lister/lib/result.ts
/** Kept-state helpers for the saved Subtopic Lister result (DESIGN.md section 9.4). Client-safe. */
import { mergeKept } from "./kept";
import type { Subtopic, SubtopicResult } from "../types";

export function subtopicKey(item: Subtopic): string {
  return item.name.trim().toLowerCase();
}

export function mergeSubtopicBatch(previous: SubtopicResult | null, generated: SubtopicResult): SubtopicResult {
  return { subtopics: mergeKept(previous?.subtopics ?? [], generated.subtopics, subtopicKey) };
}

/** How many generated subtopics are not already in the previous result (compared by name). */
export function countNewSubtopics(previous: SubtopicResult | null, generated: SubtopicResult): number {
  const seen = new Set((previous?.subtopics ?? []).map(subtopicKey));
  return generated.subtopics.filter((item) => !seen.has(subtopicKey(item))).length;
}

export function toggleSubtopicKept(result: SubtopicResult, index: number): SubtopicResult {
  return { subtopics: result.subtopics.map((item, i) => (i === index ? { ...item, kept: !item.kept } : item)) };
}
