// src/features/tools/prompt-refiner/lib/normalise.ts
// Turns raw model output into typed values so the UI never reads an unchecked field.
import type { PromptRefinerResult } from "../types";

function asRecord(raw: unknown): Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

function textOf(raw: unknown): string {
  return typeof raw === "string" ? raw : typeof raw === "number" ? String(raw) : "";
}

function textList(raw: unknown): string[] {
  const items = Array.isArray(raw) ? raw : [];
  return items.map(textOf).filter((item) => item.trim() !== "");
}

export function toPromptRefinerResult(raw: unknown): PromptRefinerResult {
  const record = asRecord(raw);
  return {
    refinedPrompt: textOf(record.refinedPrompt),
    changes: textList(record.changes),
    clarifyingQuestions: textList(record.clarifyingQuestions),
  };
}
