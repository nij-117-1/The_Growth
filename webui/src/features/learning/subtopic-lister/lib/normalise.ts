// src/features/learning/subtopic-lister/lib/normalise.ts
/** Turns raw model output and stored drafts into typed values so the screen never reads an unchecked field. */
import type { Subtopic, SubtopicResult } from "../types";

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function listOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toSubtopic(raw: unknown): Subtopic {
  const item = asRecord(raw);
  return { name: textOf(item.name), description: textOf(item.description), kept: item.kept === true };
}

export function toSubtopicResult(raw: unknown): SubtopicResult {
  const record = asRecord(raw);
  return {
    subtopics: listOf(record.subtopics).map(toSubtopic).filter((item) => item.name.trim() !== ""),
  };
}
