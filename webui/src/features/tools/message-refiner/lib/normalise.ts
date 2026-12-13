// src/features/tools/message-refiner/lib/normalise.ts
// Turns raw model output into typed values so the UI never reads an unchecked field.
import type { MessageRefinerResult } from "../types";

function asRecord(raw: unknown): Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

function textOf(raw: unknown): string {
  return typeof raw === "string" ? raw : typeof raw === "number" ? String(raw) : "";
}

export function toMessageRefinerResult(raw: unknown): MessageRefinerResult {
  const record = asRecord(raw);
  const changes = Array.isArray(record.changes) ? record.changes : [];
  return {
    refinedMessage: textOf(record.refinedMessage),
    subjectLine: textOf(record.subjectLine),
    changes: changes.map(textOf).filter((item) => item.trim() !== ""),
  };
}
