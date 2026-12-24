// src/features/learning/guides/lib/result.ts
/**
 * Actions return errors as values: Next.js hides the message of a thrown server
 * action error in production. The client unwraps the value and throws locally.
 */
import { unstable_rethrow } from "next/navigation";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function asResult<T>(task: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong. Please try again." };
  }
}

export function unwrapResult<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
