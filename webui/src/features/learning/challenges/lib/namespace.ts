// src/features/learning/challenges/lib/namespace.ts
/**
 * Storage namespace for the Challenge Giver draft. Pure, so the per-skill rule can be tested
 * without the server-only store. The key format must not change: existing drafts depend on it.
 */

export const CHALLENGE_NAMESPACE = "challenges";

/** Storage namespace for one subject's draft. Subject ids are UUIDs, so the name is safe. */
export function challengeNamespaceFor(subjectId: string): string {
  return `${CHALLENGE_NAMESPACE}-${subjectId}`;
}
