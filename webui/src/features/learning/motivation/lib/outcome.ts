/**
 * Server Action outcome. Errors come back as values, because production replaces
 * thrown Server Action messages with a generic one.
 */
export type ActionOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

/** Client side: turns a failed outcome back into a thrown error for useToolRequest. */
export function unwrap<T>(outcome: ActionOutcome<T>): T {
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data;
}
