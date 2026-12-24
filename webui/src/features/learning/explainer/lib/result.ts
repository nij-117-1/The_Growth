// src/features/learning/explainer/lib/result.ts
/**
 * Server Actions return errors as data: a thrown message is replaced by a generic one in
 * production builds, so the learner would never see what went wrong.
 */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function unwrap<T>(pending: Promise<ActionResult<T>>): Promise<T> {
  const result = await pending;
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
