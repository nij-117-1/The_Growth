// src/lib/action-result.ts
/**
 * Server Action results that reach the screen in production.
 *
 * Production builds replace the message of a thrown error from a Server Action with a generic one.
 * So a Server Action returns { ok, error } for expected failures, and only messages written for the
 * user are shown. Anything else is logged on the server and replaced with a safe fallback, so
 * internal details (API responses, file paths, keys) never reach the browser.
 */

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** An error whose message is already written for the user. `safeAction` shows it as it is. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export const GENERIC_ACTION_ERROR = "Something went wrong. Try again.";

/** True for the errors Next.js uses to redirect or show not-found. They must reach the framework. */
export function isNextControlFlow(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("digest" in error)) return false;
  const digest = (error as { digest?: unknown }).digest;
  return (
    typeof digest === "string" &&
    (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK"))
  );
}

/** Runs a server task and returns its result or a readable failure. Use inside "use server" actions. */
export async function safeAction<T>(
  task: () => Promise<T>,
  fallback: string = GENERIC_ACTION_ERROR,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    // Next's redirect() (for example to sign-in) and notFound() work by throwing. Let them through.
    if (isNextControlFlow(error)) throw error;
    if (error instanceof UserFacingError) return { ok: false, error: error.message };
    console.error("[action] failed:", error);
    return { ok: false, error: fallback };
  }
}

/**
 * Client side: turns a failed result back into a thrown Error, so existing hooks such as
 * useToolRequest keep showing the message. Use it when a page calls an action that returns ActionResult.
 */
export function unwrapAction<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
