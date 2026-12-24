/**
 * Server Actions return errors as data: Next.js replaces thrown messages with a generic one in
 * production. The client unwraps the result and rethrows, so useToolRequest shows the message.
 */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function unwrapResult<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
