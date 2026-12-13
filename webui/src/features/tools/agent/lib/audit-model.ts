// src/features/tools/agent/lib/audit-model.ts
/** Pure helpers for the audit log. No storage access. */
import type { AuditEntry } from "../types";

export const AUDIT_LIMIT = 500;
export const PREVIEW_LENGTH = 200;

export function appendToLog(entries: AuditEntry[], entry: AuditEntry, limit = AUDIT_LIMIT): AuditEntry[] {
  return [...entries, entry].slice(-limit);
}
